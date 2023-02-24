import React, { useState, useEffect, useRef } from 'react';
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
  const [postLRNMsg, setPostLRNMsg] = useState('');
  const [loading, setLoading] = useState('loading...');
  const [postSucess, setPostSuccess] = useState(false);

  const textAreaRef = useRef(null);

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
  }, [postSucess])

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

        axios.post("/api/v1/users/lrn", stringifiedLRNs, {
          headers: {
              'Content-Type': 'application/json'
          }
        })
        .then(res => {
            console.log("(LRN) res.data", res.data);
            textAreaRef.current.value = "";
            setPostLRNMsg(res.data.msg);
            setPostSuccess(!postSucess);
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
    <Input id="LRNs" name="LRNs" element="textarea" onInput={inputHandler} ref={textAreaRef} />
    <button type="submit" onClick={submitHandler}>Add to Database</button><br/>
    <span>{postLRNMsg}</span>
    
    
    <br/><br/>

    <h2>LRNs</h2>
    <span>{getLRNMsg}</span>
    <span>{loading}</span>
    <ul>
      {LRNs.sort((a,b)=>a._id-b._id).map((LRN, i) => (
        <li key={i} className="inline-block mr-3">{LRN._id}</li>
      ))}
    </ul>
    </> 
  );
}

export default LRN;
