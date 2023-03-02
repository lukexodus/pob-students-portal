import React from 'react';
import { Route, BrowserRouter as Router, Routes, Outlet } from 'react-router-dom';
import axios from "axios";
import { isLoggedIn, isLoggedOut, logout } from "./services/auth"
import { API_URL } from "./config/config";
import Auth from "./components/Auth";
import RequireAuth from './components/RequireAuth';
import RequireAdmin from './components/RequireAdmin';
import Layout from "./components/Layout";
import LRN from "./components/LRN";
import Requests from "./components/Requests";
import Dashboard from './components/Dashboard';
import Admin from './components/Admin'
import Home from './components/Home';
import Main from './components/Main';
import SubjectClass from './components/SubjectClass';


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
    <>
    <div>
      <Router>
        <Routes>

          <Route path='/auth' element={<Layout><Auth/></Layout>}/>

          <Route path='/' element={<Layout><Home/></Layout>}/>

          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>}>

            <Route index element={<Layout yout><Main/></Layout>}/>

            <Route path=":section/:subject?" element={<Layout><SubjectClass/></Layout>}/>

            <Route path='admin' element={<Layout><RequireAdmin><Admin/></RequireAdmin></Layout>}>
              <Route path='lrn' element={<LRN/>} />
              <Route path='requests' element={<Requests/>} />
            </Route>

          </Route>

        </Routes>
      </Router>
    </div>
    </>
  )
}

export default App
