import React from 'react';
import { Outlet } from 'react-router-dom';
import Nav from './Nav';
import Footer from './Footer';
import Sidebar from './Sidebar';

const Layout = ({children}) => {
  return (
    <>
      <Nav />
      <div className="container-fluid">
        <div className="row">
          <Sidebar />
          <main className="col-md-9 ms-sm-auto col-lg-10 px-md-4">
            {children}
          </main>
        </div>
      </div>
      <Footer />
    </>
  )
}

export default Layout;
