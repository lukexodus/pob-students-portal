import React from 'react';
import Nav from './Nav';
import Footer from './Footer';
import Sidebar from './Sidebar';

const Layout = ({children}) => {
  return (
    <div className="bg-indigo-600 max-w-screen min-h-screen">
      <Nav />
      <div className="flex flex-col items-center justify-between mx-auto min-h-screen">
        <div className="max-w-7xl">
          <Sidebar />
          <main className="py-4 md:px-16 lg:px-20 px-7">
            {children}
          </main>
        </div>
        <Footer className="max-w-7xl" />
      </div>
    </div>
  )
}

export default Layout;
