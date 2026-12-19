import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { type PriceResponse } from "../validators/priceValidator";
import { FileService } from "../service/fileService";
import { useRef } from "react";
import type { BendSelection } from "../utils/bendJoints";

const NO_BENDS: BendSelection[] = [];

export function useGetPrice(
    id: string | number,
    materialId: string | number | null,
    thicknessId: string | number | null,
    amount: number | null,
    bends: BendSelection[] = NO_BENDS,
): UseQueryResult<PriceResponse, Error> {
    const fileService = useRef<FileService>(FileService.getInstance());
    return useQuery<PriceResponse, Error>({
        queryKey: ["file", id, "quote", materialId, thicknessId, amount, bends],
        enabled: false,
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false,
        refetchOnMount: false,
        refetchOnReconnect: false,
        queryFn: async () => {
            if (materialId === null || thicknessId === null || amount === null || amount <= 0) {
                return { price: 0 };
            }
            return await fileService.current.quote(id, materialId, thicknessId, amount, bends);
        },
    });
}