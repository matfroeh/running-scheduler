import { useState, useEffect } from "react";
import { equipmentApi, runsApi } from "@/data";
import { toRunPayload } from "@/lib/journalAdapter";
import { useParams, useOutletContext, useNavigate } from "react-router";
import { verifyRunDetailsInput } from "@/lib";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";

export const useRunDetails = () => {
  const { week, day, runId } = useParams();
  const { runs, handleSetRun, handleRemoveRun } = useOutletContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { date, runs: runsOfDay } = runs.weeks[week].days[day];
  // Without an existing run (runId "new") saving creates one
  const run = runsOfDay.find((item) => item._id === runId) ?? { date };
  const calendarId = runs._id;

  const [isEditMode, setIsEditMode] = useState(false);
  // Changes are kept separately, so that a just uploaded run is shown as soon as it arrives
  const [changes, setChanges] = useState({});
  const formData = { ...run, ...changes };
  const [equipmentChanged, setEquipmentChanged] = useState(false);
  const [equipmentList, setEquipmentList] = useState([]);
  const [error, setError] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // show only active equipment
  const activeEquipmentList = equipmentList.filter(
    (item) => item.status === "active"
  );

  useEffect(() => {
    const fetchEquipmentList = async () => {
      try {
      setEquipmentList(await equipmentApi.list());
    } catch (error) {
      toast.error(`Error loading Equipment List: ${error.message}`);
    }
    };
    fetchEquipmentList();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setChanges((prev) => ({ ...prev, [name]: value }));
  };

  // detects changes in equipment to decide whether the equipment of the run needs to be saved; used in the onChange of the Equipment Select field
  const handleSetEquipmentChanged = (value) => {
    setEquipmentChanged(value);
  };

  const toggleEditMode = () => {
    setIsEditMode(!isEditMode);
    if (isEditMode) {
      setChanges({});
      setEquipmentChanged(false);
    }
  };

  // Overview and equipment usage depend on the runs
  const refreshTotals = () => {
    queryClient.invalidateQueries({ queryKey: ["runs"] });
    queryClient.invalidateQueries({ queryKey: ["equipmentList"] });
  };

  const update = async () => {
    if (handleInputVerification() === false) return;

    try {
      setIsUpdating(true);
      const values = toRunPayload(formData);
      if (equipmentChanged)
        values.equipmentIds = formData.equipmentId ? [formData.equipmentId] : [];
      handleSetRun(
        run._id
          ? await runsApi.update(run._id, values)
          : await runsApi.create({
              ...values,
              localDate: run.date,
              journalId: calendarId,
            })
      );
      refreshTotals();
      toast.success("Run updated successfully.");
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
        "Are you sure you want to delete this run?"
      );
      if (!confirmDelete) return;

      setIsUpdating(true);

      if (run._id) {
        await runsApi.remove(run._id);
        handleRemoveRun(run._id);
        refreshTotals();
      }
      toast.success("Run deleted successfully.");
      navigate(-1);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleInputVerification = () => {
    const isValid = verifyRunDetailsInput(formData, setError);
    return isValid;
  };

  return {
    formData,
    error,
    isUpdating,
    isEditMode,
    run,
    activeEquipmentList,
    handleChange,
    handleSetEquipmentChanged,
    toggleEditMode,
    update,
    handleDelete,
  };
};
