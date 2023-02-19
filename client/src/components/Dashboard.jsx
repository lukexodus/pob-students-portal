import React from 'react'
import { useUser } from "./contexts/UserContext";
import { Link } from 'react-router-dom';

function Dashboard() {
  const { user } = useUser();

  return (
    <div>
        <span>{JSON.stringify(user)}</span><br/>
        <Link to='/auth'>Login/Signup</Link><br/>
        <Link to='/admin/database/lrn'>LRNs</Link><br/>
        <Link to='/admin/database/requests'>Requests</Link><br/>
        Hello World!
    </div>
  )
}

export default Dashboard