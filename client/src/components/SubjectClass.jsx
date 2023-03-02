import React from 'react'
import { useParams } from "react-router-dom";

const SubjectClass = ({match}) => {
    const params = useParams();

  return (
    <div>
        {JSON.stringify(params)}
    </div>
  )
}

export default SubjectClass