import React, { useContext } from 'react';
import { Route, BrowserRouter, Routes, Link } from 'react-router-dom';
import axios from "axios";
import { isLoggedIn, isLoggedOut, logout } from "./services/auth"
import { API_URL } from "./config/config";
import Auth from "./components/Auth";
import Layout from "./components/Layout";
import RequireAuth from './components/RequireAuth';
import LRN from "./components/LRN";
import Requests from "./components/Requests";
import { UserProvider, useUser } from "./components/contexts/UserContext";


axios.defaults.baseURL = API_URL;

axios.interceptors.request.use((req) => {
  if (isLoggedOut()) { logout(); }
  const idToken = localStorage.getItem('token');
  if (isLoggedIn()) {
    req.headers['Authorization'] = idToken;
    return req;
  } else {
    return req;
  }
})

const App = () => {
  return (
    <div>
      <UserProvider>
      <BrowserRouter>
        <Routes>

          <Route path='/admin' element={<RequireAuth><Layout/></RequireAuth>}>
            <Route path='database/lrn' element={<LRN/>}>
            </Route>
            <Route path='database/requests' element={<Requests/>}>
            </Route>
          </Route>

          <Route path='/auth' element={<Auth/>}/>

          <Route path="/" element={
          <div>
            <Link to='/auth'>Login/Signup</Link><br/>
            <Link to='/admin/database/lrn'>LRNs</Link><br/>
            <Link to='/admin/database/requests'>Requests</Link><br/>
            Hello World!
          </div>
          } />
        </Routes>

      </BrowserRouter>
      </UserProvider>
    </div>
  )
}

export default App
