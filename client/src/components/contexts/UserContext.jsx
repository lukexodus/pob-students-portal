import React, { createContext, useContext, useState, useEffect } from 'react';
import { isLoggedIn, logout } from '../../services/auth';
import bcrypt from 'bcryptjs';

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
          throw err
      }

      if (result) {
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

  useEffect(() => {
    let userStringified;
    async function storeUserAndHash() {
      let hash;
      try {
          hash = await bcrypt.hash(userStringified, 10)
      } catch (err) {
          throw err
      }

      localStorage.setItem('userHash', hash);
      localStorage.setItem('user', userStringified);
    }

    if (user) {
      userStringified = JSON.stringify(user);
      storeUserAndHash()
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
