import { useState, useCallback } from "react";
import { useOutletContext, useNavigate } from "react-router";
import { toast } from "react-toastify";
import { equipmentApi, uploadImage } from "@/data";
import { toEquipmentItem, toEquipmentPayload } from "@/lib/journalAdapter";
import { dateToDatePickerFormat } from "@/lib/utils";
import { verifyEquipmentInput } from "@/lib";

export const useEquipmentForm = () => {
    const [formData, setFormData] = useState({
        name: "",
        status: "active",
        type: "",
        brand: "",
        model: "",
        distance: 0,
        time: 0,
        description: "",
        inUseSince: dateToDatePickerFormat(),
    });
    const [error, setError] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [imageUrl, setImageUrl] = useState(null);
    const [isUpdating, setIsUpdating] = useState(false);

    const { handleSetEquipmentList } = useOutletContext();
    const navigate = useNavigate();

    const handleCreate = async () => {
        if (!verifyEquipmentInput(formData, setError)) return;

        try {
            setIsUpdating(true);

            const image = selectedFile
                ? await uploadImage(selectedFile, formData.name)
                : null;
            const addedEquipment = toEquipmentItem(
                await equipmentApi.create(
                    toEquipmentPayload({ ...formData, image })
                )
            );
            handleSetEquipmentList((prev) => [...(prev ?? []), addedEquipment]);
            toast.success("Equipment successfully created");
            navigate(-1);
        } catch (error) {
            toast.error(`Error creating equipment: ${error.message}`);
        } finally {
            setIsUpdating(false);
        }
    };

    const handleChange = useCallback(
        (e) => {
            const { name, value } = e.target;
            setFormData({
                ...formData,
                [name]: value,
            });
        },
        [formData]
    );

    const handleImageChange = useCallback(async (e) => {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = () => {
            setImageUrl(reader.result);
        };
        reader.readAsDataURL(file);
        setSelectedFile(file);
    }, []);

    return {
        formData,
        handleChange,
        error,
        handleCreate,
        imageUrl,
        handleImageChange,
        isUpdating,
    };
};
