import React from 'react'

const LinkButton = ({name, link}) => {
  return (
    <a href={link}><span className='uppercase bg-indigo-400 px-[9px] py-[5px] rounded-md text-xs text-white mr-2 mb-2 inline-block'>{name}</span></a>
  )
}

export default LinkButton