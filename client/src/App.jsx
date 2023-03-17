import React from 'react';
import { Route, BrowserRouter as Router, Routes, Outlet } from 'react-router-dom';
import axios from "axios";
import { isLoggedIn, isLoggedOut, logout } from "./services/auth"
import { API_URL } from "./config/config";
import Auth from "./components/Auth";
import RequireAuth from './components/RequireAuth';
import RequireAdmin from './components/RequireAdmin';
import RequireAdmins from './components/RequireAdmins';
import RequireSuperadmin from './components/RequireSuperadmin';
import Layout from "./components/Layout";
import LRN from "./components/LRN";
import Requests from "./components/Requests";
import Dashboard from './components/Dashboard';
import Home from './components/Home';
import Main from './components/Main';
import SubjectClass from './components/SubjectClass';
import ManageSubjects from './components/ManageSubjects';
import ManageSections from './components/ManageSections';
import ManageUsers from './components/ManageUsers';
import Inventory from './components/Inventory';
import Sections from './components/Sections';
import Attendance from './components/Attendance';
import AdviseeSection from './components/AdviseeSection';
import SubjectClasses from './components/SubjectClasses';
import ReportCard from './components/ReportCard';
import ModalsSpace from './components/ModalsSpace';
import Profile from './components/Profile';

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

axios.interceptors.response.use(
  (res) => {
    if (isLoggedIn()) {
      if (res.data.logoutRequired && res.data.logoutRequired === true) {
          logout();
          localStorage.setItem("authMessage", "There has been some school structural changes. Relogin required.");
          window.location.href = '/auth'
      } else {
        localStorage.removeItem("authMessage");
      }
    }
    return res
  },
  (error) => {
    if (error.response.status === 404) {
      console.log('Error: Resource not found');
    } else if (error.response.status === 500) {
      console.log('Error: Internal server error');
    }
    
    return Promise.reject(error);
  }
);

const App = () => {
  return (
    <>
    <div>
      <Router>
        <ModalsSpace>
          <Routes>

            <Route path='/auth' element={<Layout><Auth/></Layout>}/>

            <Route path='/' element={<Layout><Home/></Layout>}/>

            <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>}>

              <Route index element={<Layout><Main/></Layout>}/>

              <Route path="sections" element={<Layout><Sections/></Layout>}/>
              <Route path="inventory" element={<Layout><Inventory/></Layout>}/>
              <Route path="attendance" element={<Layout><Attendance/></Layout>}/>
              <Route path="report-card" element={<Layout><ReportCard/></Layout>}/>
              <Route path="profile" element={<Layout><Profile/></Layout>}/>

              <Route path='admin' element={<Layout><RequireAdmins><Outlet/></RequireAdmins></Layout>}>
                <Route path='lrn' element={<LRN/>} />
                <Route path='requests' element={<Requests/>} />
                <Route path='advisee-section' element={<AdviseeSection/>} />
                <Route path='subject-classes' element={<SubjectClasses/>} />
              </Route>

              <Route path='superadmin' element={<Layout><RequireSuperadmin><Outlet/></RequireSuperadmin></Layout>}>
                <Route path='sections' element={<ManageSections/>} />
                <Route path='subjects' element={<ManageSubjects/>} />
                <Route path='users' element={<ManageUsers/>} />
              </Route>

              <Route path=":section/:subject" element={<Layout><SubjectClass/></Layout>}/>

            </Route>

          </Routes>
        </ModalsSpace>
      </Router>
    </div>
    </>
  )
}

export default App
