import React from 'react';
import { Route, BrowserRouter, Routes, Link } from 'react-router-dom';
import './App.css'
import Auth from "./components/Auth";
import Layout from "./components/Layout";
import AddLRN from "./components/AddLRN";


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
