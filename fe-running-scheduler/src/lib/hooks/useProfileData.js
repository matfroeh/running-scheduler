import { useAuth } from "@/context";
import { useState, useCallback } from "react";
import { useNavigate } from "react-router";
import { updateUser, deleteUser, getImageUrl, uploadImage } from "@/data";
import { toast } from "react-toastify";

export const useProfileData = () => {
  const { user, setUser, logOut } = useAuth();
  const [selectedFile, setSelectedFile] = useState(null);
  const [imageUrl, setImageUrl] = useState("");
  const navigate = useNavigate();

  const handleImageChange = useCallback(async (e) => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      setImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
    setSelectedFile(file);
  }, []);

  const handleUpdate = async () => {
    try {
      // The picture is the only thing that can be changed here.
      // The backend deletes the replaced image.
      if (selectedFile) {
        const profileImageId = await uploadImage(selectedFile, "profilePicture");
        setUser(await updateUser({ profileImageId }));
        setSelectedFile(null);
      }
      toast.success("Successfully updated profile");
      navigate(-1);
    } catch (error) {
      toast.error(`Error: ${error.message}`);
    }
  };

  const deleteAccount = async () => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete your account including all your date?"
    );
    if (!confirmDelete) return;
    else {
      const confirmDelete = window.confirm(
        "Please confirm that you want to delete your account. This action cannot be undone."
      );
      if (!confirmDelete) return;
    }
    try {
      await deleteUser();
      toast.success("Account deleted successfully");
      logOut();
    } catch (error) {
      toast.error(`Error deleting account: ${error.message}`);
    }
  };

  return {
    user,
    handleUpdate,
    deleteAccount,
    imageUrl,
    image: getImageUrl(user.profileImageId),
    handleImageChange,
  };
};
