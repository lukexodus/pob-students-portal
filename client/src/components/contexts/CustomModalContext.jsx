import React, { createContext, useContext, useState } from 'react';
import AddAnnouncement from '../AddAnnouncement';

const CustomModalContext = createContext();

export const useCustomModal = () => useContext(CustomModalContext);

export const CustomModalProvider = ({ children }) => {
  const defaultContent = <AddAnnouncement/>

  const [customModal, setCustomModal] = useState(defaultContent);

  return (
    <CustomModalContext.Provider value={{customModal, setCustomModal}}>
      {children}
    </CustomModalContext.Provider>
  );
};
