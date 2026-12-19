import { useParams } from "react-router";
import {
  useBendControls,
  useGetGlb,
  useGetPrice,
  useQuoter,
} from "../hooks";
import Quoter from "../components/quoter";
import Resume from "../components/resume";
import Render3D from "../components/render3d";
import BendControls from "../components/bendControls";
import { toBendSelections, type BendJoint } from "../utils/bendJoints";
import {
  useGetMaterials,
  useGetThicknessByMaterialId,
} from "@/materialModule/hooks";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import PaymentDialog from "@/paymentModule/components/paymentDialog";
import { useDebouncedValue } from "@/utilities/hooks";
import { toast } from "sonner";

const BEND_QUOTE_DELAY_MS = 400;

export default function QuoterPage() {
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [bendJoints, setBendJoints] = useState<BendJoint[]>([]);
  const { fileId } = useParams<{ fileId: string }>();
  const { data: GlbData } = useGetGlb(fileId!);
  const bendControls = useBendControls(bendJoints);
  const {
    materialId,
    thicknessId,
    setMaterialId,
    setThicknessId,
    amount,
    setAmount,
  } = useQuoter();
  // Los dobleces que el visor muestra, con la misma identidad que el GLB trae.
  const bends = useMemo(
    () => toBendSelections(bendJoints, bendControls.values),
    [bendJoints, bendControls.values],
  );
  // Se espera a que el usuario deje de mover el ángulo antes de cotizar.
  const quotedBends = useDebouncedValue(bends, BEND_QUOTE_DELAY_MS);
  const {
    data: priceData,
    error: quoteError,
    isFetching,
    isPlaceholderData,
    refetch,
  } = useGetPrice(fileId!, materialId, thicknessId, amount, quotedBends);
  const bendsChanged = useMemo(
    () => JSON.stringify(bends) !== JSON.stringify(quotedBends),
    [bends, quotedBends],
  );
  // Mientras haya una cotización pendiente no se puede pagar con un precio viejo.
  const quotePending = isFetching || isPlaceholderData || bendsChanged;
  const hasSelection =
    materialId != null && thicknessId != null && amount != null && amount > 0;
  const { data: materials } = useGetMaterials();
  const { data: thicknesses } = useGetThicknessByMaterialId(materialId);
  useEffect(() => {
    if (materialId === null || thicknessId === null) {
      setThicknessId(null);
      return;
    }
    if (!thicknesses) {
      return;
    }
    if (thicknesses.findIndex((t) => t.thicknessId == thicknessId) === -1) {
      setThicknessId(null);
      return;
    }
    refetch();
  }, [materialId, thicknessId, amount, quotedBends, refetch, thicknesses, setThicknessId]);
  useEffect(() => {
    if (quoteError) {
      toast.error(quoteError.message);
    }
  }, [quoteError]);

  return (
    <div className="h-full flex flex-col">
      {GlbData && (
        <div className="flex-1 min-h-0">
          <Render3D
            file={GlbData}
            thickness={10.0}
            bendValues={bendControls.values}
            onBendJointsChange={setBendJoints}
          />
        </div>
      )}
      {GlbData && bendJoints.length > 0 && (
        <BendControls
          joints={bendJoints}
          values={bendControls.values}
          onDirectionChange={bendControls.setDirection}
          onAngleChange={bendControls.setAngle}
          onReset={bendControls.reset}
        />
      )}
      <Quoter
        materials={materials || []}
        materialId={materialId!}
        setMaterialId={setMaterialId}
        thicknesses={thicknesses || []}
        thicknessId={thicknessId!}
        setThicknessId={setThicknessId}
        amount={amount}
        setAmount={setAmount}
      />
      {priceData && hasSelection && (
        <Resume
          materialId={materialId!}
          thicknessId={thicknessId!}
          materials={materials || []}
          thicknesses={thicknesses || []}
          amount={amount!}
          price={priceData.price}
          area={priceData.area}
          perimeter={priceData.perimeter}
          folds={priceData.folds}
          foldDegrees={priceData.foldDegrees}
          foldLength={priceData.foldLength}
        />
      )}
      <div className="w-full flex justify-center p-4">
        <Button
          className="basis-full md:basis-auto lg:basis-[32%] lg:py-6 m-4"
          onClick={() => setIsPaymentOpen(true)}
          disabled={!priceData || !hasSelection || quotePending}
        >
          {quotePending ? "Cotizando..." : "Pagar"}
        </Button>
      </div>
      {priceData && hasSelection && (
        <PaymentDialog
          items={[
            {
              materialId: materialId!,
              thicknessId: thicknessId!,
              fileId: fileId!,
              amount: amount!,
              bends,
            },
          ]}
          isOpen={isPaymentOpen}
          onClose={() => setIsPaymentOpen(false)}
        />
      )}
    </div>
  );
}
