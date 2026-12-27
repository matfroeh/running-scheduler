import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router";
import { toast } from "react-toastify";
import { equipmentApi, getImageUrl, uploadImage } from "@/data";
import { toEquipmentItem, toEquipmentPayload } from "@/lib/journalAdapter";
import { verifyEquipmentInput } from "@/lib";

export const useEquipmentDetails = (handleSetLoading) => {
  const { equipmentId } = useParams();
  const { handleSetEquipmentList } = useOutletContext();
  const navigate = useNavigate();

  const [original, setOriginal] = useState({});
  const [formData, setFormData] = useState({});
  const [selectedFile, setSelectedFile] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [error, setError] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    let ignore = false;

    const loadDetails = async () => {
      try {
        const item = toEquipmentItem(await equipmentApi.get(equipmentId));
        if (ignore) return;
        setOriginal(item);
        setFormData(item);
      } catch (error) {
        console.error(error);
      } finally {
        if (!ignore) handleSetLoading(false);
      }
    };

    loadDetails();

    return () => {
      ignore = true;
    };
  }, [equipmentId]);

  const handleUpdate = async () => {
    if (!verifyEquipmentInput(formData, setError)) return;

    try {
      setIsUpdating(true);
      // The backend deletes the replaced image
      const image = selectedFile
        ? await uploadImage(selectedFile, formData.name)
        : formData.image;
      const updated = toEquipmentItem(
        await equipmentApi.update(
          equipmentId,
          toEquipmentPayload({ ...formData, image }, original)
        )
      );
      handleSetEquipmentList((prev) =>
        prev?.map((item) => (item._id === equipmentId ? updated : item))
      );
      toast.success("Equipment updated successfully");
      navigate(-1);
    } catch (error) {
      toast.error(`Error: ${error.message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this equipment?"))
      return;

    try {
      setIsUpdating(true);
      await equipmentApi.remove(equipmentId);
      handleSetEquipmentList((prev) =>
        prev?.filter((item) => item._id !== equipmentId)
      );
      toast.success("Deleted successfully");
      navigate(-1);
    } catch (error) {
      toast.error(`Error deleting equipment: ${error.message}`);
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
    handleUpdate,
    handleDelete,
    handleImageChange,
    imageUrl,
    image: getImageUrl(formData.image),
    isUpdating,
  };
};
