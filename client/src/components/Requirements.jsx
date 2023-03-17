import React from 'react'
import { MdOutlineAdd } from 'react-icons/md';
import { useCustomModal } from './contexts/CustomModalContext';
import AddRequirement from './AddRequirement';
import RequirementAdmin from './RequirementAdmin';
import RequirementStudent from './RequirementStudent';

const Requirements = ({requirements, isRequirementsReady, user, ...props}) => {
    const { setCustomModal } = useCustomModal();

  return (
    <div className={`flex flex-col space-y-2 ${props.className && props.className}`}>
      <div className="flex justify-between flex-wrap">
        <h2 className="pr-16">Requirements</h2>
        {user.role === "admin" && !user.nonTeaching ? <span className="flex items-center hover:underline" onClick={() => {setCustomModal(<AddRequirement setRefetch={props.setRefetch} params={props.params}/>)}}>
          <MdOutlineAdd size={20} className="text-white"/>
          <h5>Add Requirement</h5></span> : <></>}
      </div>

      {isRequirementsReady ? requirements.length !== 0 ?
      <div className="flex flex-col space-y-3">
        <ul className={`flex flex-col space-y-2`}>
        {requirements.map((requirement, i) => (
          <li key={i} className="w-full">{requirement}</li>
        ))}
        </ul>
      </div> : <span>No Requirements</span>
      : <span>Loading...</span>}
    </div>
  )
}

export default Requirements
