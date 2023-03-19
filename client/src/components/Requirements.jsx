import React, {useState} from 'react'
import { MdOutlineAdd } from 'react-icons/md';
import { useCustomModal } from './contexts/CustomModalContext';
import AddRequirement from './AddRequirement';
import RequirementAdmin from './RequirementAdmin';
import RequirementStudent from './RequirementStudent';
import Spinner from './Spinner';
import ButtonGroup from './ButtonGroup';

const adminTabs = [
  {
      name: "Incomplete",
      value: "incomplete",
  },
  {
      name: "Completed",
      value: "completed",
  }
]

const studentTabs = [
  {
      name: "Unfinished",
      value: "unfinished",
  },
  {
      name: "Finished",
      value: "finished"
  }
]

const Requirements = ({requirements, isRequirementsReady, user, studentsNum, tab, setTab, defaultTab, ...props}) => {
    let tabs;
    if (user.role === 'admin') {
      tabs = adminTabs;
    } else if (user.role === 'student') {
      tabs = studentTabs;
    }

    const { setCustomModal } = useCustomModal();

  return (
    <div className={`flex flex-col space-y-2 ${props.className && props.className} border-indigo-300 border-opacity-50 border-2 p-5 lg:p-6 xl:p-8 shadow-lg rounded-lg`}>
      <div className="flex justify-between flex-wrap">
        <h2 className="pr-32">Requirements</h2>
        {user.role === "admin" && !user.nonTeaching ? <span className="flex items-center hover:underline" onClick={() => {setCustomModal(<AddRequirement setRefetch={props.setRefetch} params={props.params}/>)}}>
          <MdOutlineAdd size={20} className="text-white"/>
          <h5 className="my-0">Add Requirement</h5>
        </span> : <></>}
      </div>

      <div className="py-2"><ButtonGroup options={tabs} stateHandler={setTab} state={tab} /></div>

      {isRequirementsReady ? requirements.length !== 0 ?
      <div className="flex flex-col items-center justify-center">
        <ul className={`flex flex-col space-y-3 2xl:space-y-0 2xl:flex-row 2xl:flex-wrap w-full`}>
        {requirements.map((requirement, i) => (
          <li key={i} className="w-full 2xl:w-1/2 "><RequirementAdmin requirement={requirement} studentsNum={studentsNum} /></li>
        ))}
        </ul>
      </div> : <span>No {tab} requirements</span>
      : <Spinner/> }
    </div>
  )
}

export default Requirements
