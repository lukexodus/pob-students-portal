import React, { createContext, useContext, useState, useEffect } from 'react';
import { isLoggedIn, logout } from '../../services/auth';
import bcrypt from 'bcryptjs';
import useUpdateEffect from '../hooks/useUpdateEffect';

const StateContext = createContext(null);

export function StateProvider(props) {
  const [state, setStateContext] = useState(null);

  useEffect(() => {
    const stateObject = localStorage.getItem('state');
    const storedState = JSON.parse(stateObject);
    const hash = localStorage.getItem('stateHash');

    async function checkStateAndHash() {
      let result;
      try {
          result = await bcrypt.compare(stateObject, hash)
      } catch (err) {
        logout();
        throw err
      }

      if (result) {
        console.log("State data is valid.")
        setStateContext(storedState);
      } else {
        console.log("State data has been tampered with. Logging out...")
        logout();
      }
    }

    if (isLoggedIn() && storedState && hash) {
      checkStateAndHash();
    } else {
      logout();
    }
  }, []);

  useUpdateEffect(() => {
    let stateStringified;
    async function storeStateHash() {
      let hash;
      try {
          hash = await bcrypt.hash(stateStringified, 8)
      } catch (err) {
        logout();
        throw err
      }

      localStorage.setItem('stateHash', hash);
    }

    if (state) {
      stateStringified = JSON.stringify(state);
      localStorage.setItem('state', stateStringified);
      storeStateHash()
    }
  }, [state]);

  return (
    <StateContext.Provider value={{ state, setStateContext }}>
      {props.children}
    </StateContext.Provider>
  );
}

export function useStateContext() {
  return useContext(StateContext);
}
