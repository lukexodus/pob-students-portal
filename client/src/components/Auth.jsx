import { useState, useEffect, useCallback } from 'react';
import { useForm } from './hooks/form-hook';
import Input from "./Input";
import Select from "./Select";
import roles from "../config/roles";
import sections from "../config/sections";
 
const Auth = (props) => {
    const [formState, inputHandler] = useForm({
        email: { value: ''},
        password: {value: ''},
        firstName: {value: ''},
        lastName: {value: ''},
        role: {value: 'student'},
        LRN: {value: ''},
        section: { value: '' },
        gradeLevel: { value: '' }
    })

    const [isLoginMode, setIsLoginMode] = useState(true);
    const [authRoute, setAuthRoute] = useState("/api/v1/users/register");

    const sectionHandler = useCallback(inputHandler, [formState.section])

    useEffect(() => {
        sectionHandler(gradeLevel, formState.section.match(/^\d*/))
    }, [formState.section])

    const switchModeHandler = () => {
        if(!isLoginMode) {
            setAuthRoute("/api/v1/users/register");
            setFormData({
                name: undefined
            })
        } else {
            setAuthRoute("/api/v1/users/login");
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
    }

    return ( 
        <>
        <form onSubmit={authSubmitHandler} action={authRoute} method="POST">
            {!isLoginMode && (
            <>
            <Input element="input" id="firstName" name="firstName" type="text" label="First Name"
                    onInput={inputHandler} required="required" />
            <Input element="input" id="lastName" name="lastName" type="text" label="Last Name"
                    onInput={inputHandler} required="required" />
            <Select id="role" name="role" label="Select Role" arrayOfData={roles} onSelect={inputHandler} />
            </>
            )}

            {(!isLoginMode && formState.role === 'student') && (
            <>
            <Input element="input" id="lrn" name="lrn" type="text" label="LRN"
                    onInput={inputHandler} required="required" />
            <Select id="section" name="section" label="Select Section" arrayOfData={sections} onSelect={inputHandler} />
            </>
            )}
            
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
