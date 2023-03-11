import React, { useState } from 'react'
import { useParams, useLocation } from "react-router-dom";
import { useForm, processFormState } from './hooks/formHook'
import { useToast } from './contexts/ToastContext'
import Input from './Input'
import Button from './Button'
import Select from './Select'

const AddAnnouncement = () => {
    const { setToast } = useToast();


  return (
    <><h3 className="mb-4 text-xl font-medium text-gray-900 ">Add Announcement</h3>
  <form className="space-y-6" action="#">
      <div>
          <label htmlFor="email" className="block mb-2 text-sm font-medium text-gray-900 ">Your email</label>
          <input type="email" name="email" id="email" className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" placeholder="name@company.com" required />
      </div>
      <div>
          <label htmlFor="password" className="block mb-2 text-sm font-medium text-gray-900">Your password</label>
          <input type="password" name="password" id="password" placeholder="••••••••" className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" required />
      </div>
      <div className="flex justify-between">
          <div className="flex items-start">
              <div className="flex items-center h-5">
                  <input id="remember" type="checkbox" value="" className="w-4 h-4 border border-gray-300 rounded bg-gray-50 focus:ring-3 focus:ring-blue-300" required />
              </div>
              <label htmlFor="remember" className="ml-2 text-sm font-medium text-gray-900">Remember me</label>
          </div>
          <a href="#" className="text-sm text-blue-700 hover:underline">Lost Password?</a>
      </div>
      <button type="submit" className="w-full text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center">Login to your account</button>
      <div className="text-sm font-medium text-gray-500">
          Not registered? <a href="#" className="text-blue-700 hover:underline">Create account</a>
      </div>
  </form></>
  )
}

export default AddAnnouncement