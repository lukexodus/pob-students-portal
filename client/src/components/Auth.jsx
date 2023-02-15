import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from './hooks/form-hook';
import Input from "./Input";
import Select from "./Select";
import roles from "../config/roles";
import sections from "../config/sections";
import { API_URL } from "../config/config";
 
const Auth = (props) => {
    const [formState, inputHandler, setFormData] = useForm({
        email: { value: ''},
        password: {value: ''},
        firstName: {value: ''},
        lastName: {value: ''},
        role: {value: ''},
        LRN: {value: 0},
        section: { value: '' },
        adviseeSection: { value: '' },
        gradeLevel: { value: '' }
    })

    const [isLoginMode, setIsLoginMode] = useState(true);
    const [authRoute, setAuthRoute] = useState(`${API_URL}/api/v1/users/register`);

    const gradeLevelHandler = useCallback(inputHandler, [formState.section])

    useEffect(() => {
        gradeLevelHandler("gradeLevel", formState.inputs.section.value.match(/^\d*/)[0])
    }, [formState.inputs.section.value])

    const switchModeHandler = () => {
        if(!isLoginMode) {
            setAuthRoute(`${API_URL}/api/v1/users/register`);
            setFormData({
                name: undefined
            })
        } else {
            setAuthRoute(`${API_URL}/api/v1/users/login`);
            setFormData({
                ...formState.inputs,
                name: {value: ''}
            })
        }
        setIsLoginMode(prevMode => !prevMode);
    };  

    const authSubmitHandler = (event) => {
        event.preventDefault();
        console.log(formState.inputs);

        fetch({authRoute}, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(formState.inputs)
          })
          .then(res => res.json())
          .then(data => {
            console.log(data);
          })
          .catch(error => {
            console.error(error);
          });
    }

    return ( 
        <>
        <form onSubmit={authSubmitHandler}>
            {!isLoginMode && (
            <>
            <Input element="input" id="firstName" name="firstName" type="text" label="First Name"
                    onInput={inputHandler} required="required" />
            <Input element="input" id="lastName" name="lastName" type="text" label="Last Name"
                    onInput={inputHandler} required="required" />
            <Select id="role" name="role" label="Select Role" arrayOfData={roles} onSelect={inputHandler} />
            </>
            )}

            {(!isLoginMode && formState.inputs.role.value === 'student') && (
            <>
            <Input element="input" id="lrn" name="lrn" type="number" label="LRN"
                    onInput={inputHandler} required="required" />
            <Select id="section" name="section" label="Select Section" arrayOfData={sections} onSelect={inputHandler} />
            </>
            )}

            {(!isLoginMode && formState.inputs.role.value === 'admin') && (
            <>
            <Select id="adviseeSection" name="adviseeSection" label="Select Advisee Section" arrayOfData={sections} onSelect={inputHandler} />
            </>
            )}

            {/* TODO */}
            {/* {(!isLoginMode && formState.inputs.role.value === 'parent') && (
            <>
            <Input element="input" id="lrn" name="lrn" type="text" label="LRN"
                    onInput={inputHandler} required="required" />
            <Select id="section" name="section" label="Select Section" arrayOfData={sections} onSelect={inputHandler} />
            </>
            )} */}

            <Input id="email" name="email" element="input" type="email" label="E-mail" onInput=  {inputHandler} />
            <Input id="password" name="password" element="input" type="password" label="Password"
                onInput={inputHandler} />
            <button type="submit">{isLoginMode ? 'LOGIN' : 'SIGNUP'}</button>
            <button type="button" onClick={switchModeHandler} >
                SWITCH TO {isLoginMode ? 'SIGNUP' : 'LOGIN'}
            </button>
            </form>
        </> 
    );
}

export default Auth;
