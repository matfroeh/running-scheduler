import { useParams, useOutletContext, useNavigate } from "react-router";
import { workoutsApi } from "@/data";
import { toWorkoutPayload } from "@/lib/journalAdapter";
import { useState } from "react";
import { toast } from "react-toastify";
import { verifyScheduleDetailsInput } from "@/lib";

export const useScheduleDetails = () => {
  const { week, day } = useParams();
  const { schedule, handleSetWorkout, handleRemoveWorkout } = useOutletContext();

  // set the formData to the training day object of the selected day
  const trainingDay = schedule.weeks[week].days[day];
  const calendarId = schedule._id;
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ ...trainingDay });
  const [error, setError] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const update = async () => {
    if (!handleInputVerification()) return;
    try {
      setIsUpdating(true);
      const values = toWorkoutPayload(formData);
      handleSetWorkout(
        trainingDay._id
          ? await workoutsApi.update(trainingDay._id, values)
          : await workoutsApi.create({
              ...values,
              date: trainingDay.date,
              journalId: calendarId,
            })
      );

      toast.success("Training Day updated successfully");
      navigate(-1);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    try {
      // alert with a confirmation box
      const confirmDelete = window.confirm(
        "Are you sure you want to delete this scheduled training?"
      );
      if (!confirmDelete) return;

      setIsUpdating(true);

      if (trainingDay._id) {
        await workoutsApi.remove(trainingDay._id);
        handleRemoveWorkout(trainingDay._id);
      }
      toast.success("Scheduled Training deleted successfully");
      navigate(-1);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleInputVerification = () => {
    return verifyScheduleDetailsInput(formData, setError);
  };

  return {
    formData,
    error,
    isUpdating,
    handleChange,
    handleDelete,
    update,
  };
};
