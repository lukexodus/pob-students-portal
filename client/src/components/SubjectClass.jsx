import React from 'react'
import { useParams } from "react-router-dom";

const SubjectClass = () => {
    const params = useParams();
    const section = params.section;

  return (
    <div>
      {section}
    </div>
  )
}

export default SubjectClass