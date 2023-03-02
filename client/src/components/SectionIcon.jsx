import React from 'react'

const SectionIcon = ({alpha2, ...props}) => {
  return (
    <div className="flex items-center justify-center">
        <div className="h-10 w-10 rounded-full text-white bg-indigo-600 hover:bg-indigo-400 flex items-center justify-center font-semibold text-lg">{alpha2}</div>
    </div>
  )
}

export default SectionIcon