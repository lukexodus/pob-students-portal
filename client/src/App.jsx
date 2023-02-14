import React, { useEffect, useState } from 'react';
import {Route, BrowserRouter, Routes} from 'react-router-dom';
import Auth from "./components/Auth";

const App = () => {
  return (
    <div>App</div>
    // <BrowserRouter>
    //   <Routes>
    //     <Route path='/auth' element={<Auth/>}/>
    //     <Route path="/" element={<div>Hello World!</div>} />
    //   </Routes>
    // </BrowserRouter>
  )
}

export default App
