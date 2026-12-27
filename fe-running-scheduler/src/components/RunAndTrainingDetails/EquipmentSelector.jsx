const EquipmentSelector = ({equipmentId, handleEquipmentChange, activeEquipmentList}) => {
  return (
    <select
    className="select select-bordered w-full mt-2"
    value={equipmentId ?? ""}
    name="equipmentId"
    onChange={handleEquipmentChange}
  >
    <option value="" defaultValue="Select equipment used">
      Select equipment used
    </option>
    {activeEquipmentList.map((item) => (
      <option key={item.id} value={item.id}>
        {item.name}
      </option>
    ))}
  </select>
  )
}

export default EquipmentSelector