import React from 'react';
import { Route, BrowserRouter, Routes, Link } from 'react-router-dom';
import axios from "axios";
import './App.css'
import Auth from "./components/Auth";
import Layout from "./components/Layout";
import AddLRN from "./components/AddLRN";

// axios.defaults.baseURL = API_URL;

axios.interceptors.request.use((req) => {
  const idToken = localStorage.getItem('token');
  if (idToken) {
    const newReq = {...req, Authorization: idToken};
    console.log(newReq);
    return newReq;
  } else {
    return req;
  }
})

const App = () => {
  return (
    <div>
      <BrowserRouter>
        <Routes>

          <Route path='/admin' element={<Layout/>}>
            <Route path='database/lrn' element={<AddLRN/>}>
            </Route>
          </Route>

          <Route path='/auth' element={<Auth/>}/>

          <Route path="/" element={
          <div>
            <Link to='/'>Home</Link><br/>
            <Link to='/auth'>Login/Signup</Link><br/>
            <Link to='/admin/database/lrn'>LRNs</Link><br/>
            Hello World!</div>
    } />
        </Routes>

      </BrowserRouter>
    </div>
  )
}

export default App
