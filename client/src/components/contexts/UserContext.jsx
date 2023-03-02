import React, { createContext, useContext, useState, useEffect } from 'react';
import { isLoggedIn, logout } from '../../services/auth';
import bcrypt from 'bcryptjs';
import useUpdateEffect from '../hooks/useUpdateEffect';

const UserContext = createContext(null);

export function UserProvider(props) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userObject = localStorage.getItem('user');
    const storedUser = JSON.parse(userObject);
    const hash = localStorage.getItem('userHash');

    async function checkUserAndHash() {
      let result;
      try {
          result = await bcrypt.compare(userObject, hash)
      } catch (err) {
        logout();
        throw err
      }

      if (result) {
        console.log("User data is valid.")
        setUser(storedUser);
      } else {
        console.log("User data has been tampered with. Logging out...")

        logout();
      }
    }

    if (isLoggedIn() && storedUser && hash) {
      checkUserAndHash();
    } else {
      logout();
    }
  }, []);

  useUpdateEffect(() => {
    let userStringified;
    async function storeUserHash() {
      let hash;
      try {
        hash = await bcrypt.hash(userStringified, 8)
      } catch (err) {
        logout();
        throw err
      }

      localStorage.setItem('userHash', hash);
    }

    if (user) {
      userStringified = JSON.stringify(user);
      localStorage.setItem('user', userStringified);
      storeUserHash()
    }
  }, [user]);

  return (
    <UserContext.Provider value={{ user, setUser }}>
      {props.children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
