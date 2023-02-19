import React, { useState, useEffect } from 'react';
import axios from "axios";
import { useForm } from './hooks/form-hook';
import Input from "./Input";
import { validateLRN } from "../utils/utils";

const validateInput = (LRNsStr) => {

  let validationStr = '';

  const LRNs = LRNsStr.split('\n')

  for (let i = 0; i < LRNs.length; i++) {
    validationStr = validateLRN(LRNs[i]);
    if (validationStr) { break; }
  }

  if (validationStr) { return [null, validationStr]; }
  return [LRNs, ''];

}
  
const LRN = (props) => {
  const [validationMsg, setvalidationMsg] = useState('')
  const [LRNs, setLRNs] = useState([]);
  const [getLRNMsg, setGetLRNMsg] = useState('');
  const [loading, setLoading] = useState('loading...');

  useEffect(() => {
    axios.get('/api/v1/users/lrn')
      .then(res => {
        if (res.data.success) {
          setLRNs(res.data.LRNs);
        } else {
          setGetLRNMsg(res.data.msg);
        }
        setLoading('');
      })
      .catch(error => {
        console.error(error);
      });
  }, [])

  const [formState, inputHandler] = useForm({
      LRNs: { value: ''}
  })

  const submitHandler = (event) => {
      event.preventDefault();

      const [LRNs, validationStr] = validateInput(formState.inputs.LRNs.value);
      
      if (validationStr) {
        setvalidationMsg(validationStr)
        return
      } else {
        setvalidationMsg('')
        const objectLRNs = JSON.stringify(LRNs.map((lrn) => {
          return { _id: Number(lrn) };
        }));
        const stringifiedLRNs = JSON.stringify({ LRNs: objectLRNs });
        console.log("stringifiedLRNs ", stringifiedLRNs)

        axios.post("/api/v1/users/lrn", stringifiedLRNs, {
          headers: {
              'Content-Type': 'application/json'
          }
        })
        .then(res => {
            console.log("(LRN) res.data ", res.data);
        })
        .catch(error => {
            console.log("(LRN) An error occured.")
            console.error(error);
        })
      }
  }

  return ( 
    <>
    <h2>Add LRNs</h2>
    <small>Please type one LRN per line.</small><br/>
    <span>{validationMsg}</span>
    <Input id="LRNs" name="LRNs" element="textarea" label="Add LRNs" onInput={inputHandler} />
    <button type="submit" onClick={submitHandler}>Add to Database</button>
    
    <br/><br/>

    <h2>LRNs</h2>
    <span>{getLRNMsg}</span>
    <span>{loading}</span>
    <ul>
      {LRNs.map((LRN, i) => (
        <li key={i}>{LRN._id}</li>
      ))}
    </ul>
    </> 
  );
}

export default LRN;
