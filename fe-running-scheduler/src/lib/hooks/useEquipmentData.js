import { useCallback } from "react";
import { useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { equipmentApi } from "@/data";
import { toEquipmentItem } from "@/lib/journalAdapter";
import { useAuth } from "@/context";
import { ACTIVE } from "@/lib/constants";

// Active equipment first, newest first
const sortedEquipmentList = (list) => [
    ...list.filter((item) => item.status === ACTIVE).reverse(),
    ...list.filter((item) => item.status !== ACTIVE),
];

export const useEquipmentData = () => {
    const { user } = useAuth();

    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const {
        data: equipmentList,
        isLoading: loading,
        error: errors,
    } = useQuery({
        queryKey: ["equipmentList", user.userId],
        queryFn: async () =>
            sortedEquipmentList((await equipmentApi.list()).map(toEquipmentItem)),
    });

    const handleSetEquipmentList = useCallback(
        (newList) => {
            queryClient.setQueryData(["equipmentList", user.userId], newList);
        },
        [queryClient, user.userId]
    );

    const openEquipmentDetails = (equipmentId) => navigate(`${equipmentId}`);

    return {
        equipmentList,
        handleSetEquipmentList,
        loading,
        errors,
        openEquipmentDetails,
    };
};
