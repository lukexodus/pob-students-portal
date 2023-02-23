import React from 'react'
import { useUser } from "./contexts/UserContext";
import { Link } from 'react-router-dom';
import ScheduleInput from './ScheduleInput';

function Dashboard() {
  const { user } = useUser();
  const userStringified = JSON.stringify(user);
  
  return (
    <div>
        {(userStringified !== "null") ? (<><span>{userStringified}</span><br/></>) : ""}
        <Link to='/auth'>Login/Signup</Link><br/>
        <Link to='/admin/database/lrn'>LRNs</Link><br/>
        <Link to='/admin/database/requests'>Requests</Link><br/>
        {/* <ScheduleInput/> */}
    </div>
  )
}

export default Dashboard
