import React, { useState, useEffect, useCallback } from 'react';
import { useForm, processFormState } from './hooks/form-hook';
import Input from "./Input";
import Select from "./Select";
import Button from "./Button";
import roles from "../config/roles";
import sections from "../config/sections";
import subjects from "../config/subjects";
import { API_URL } from "../config/config";
import { removeFromList } from "../utils/utils";

const validateForm = (formState) => {
    
}
 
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
        subjectClasses: { value: {} },
        gradeLevel: { value: '' }
    })

    const [midDataState, midInputHandler] = useForm({
        subject: { value: '' },
        section: { value: '' },
        subjectClass: { value: {} }
    })

    const [render, setRender] = useState(false);
    const [isLoginMode, setIsLoginMode] = useState(true);
    const [authRoute, setAuthRoute] = useState(`${API_URL}/api/v1/users/register`);

    const gradeLevelHandler = useCallback(inputHandler, [formState.section])

    useEffect(() => {
        gradeLevelHandler("gradeLevel", formState.inputs.section.value.match(/^\d*/)[0])
    }, [formState.inputs.section.value])

    const switchModeHandler = () => {
        if(!isLoginMode) {
            setAuthRoute(`${API_URL}/api/v1/users/register`);
        } else {
            setAuthRoute(`${API_URL}/api/v1/users/login`);
        }
        setIsLoginMode(prevMode => !prevMode);
    };  

    const addSubjectClassHandler = () => {
        const subjectClasses = formState.inputs.subjectClasses.value;
        const subjectClass = midDataState.inputs.subjectClass.value;
        const subject = Object.keys(subjectClass)[0];
        if (!subjectClasses[subject]) {
            setFormData({
                ...formState.inputs,
                subjectClasses: {value: subjectClasses.push(subjectClass)}
            })
            setRender(!render);
        }
    }; 

    const authSubmitHandler = (event) => {
        event.preventDefault();
        console.log("Form State: ", formState.inputs);
        console.log("processed Form State: ", processFormState(formState.inputs));

        // fetch({authRoute}, {
        //     method: 'POST',
        //     headers: {
        //       'Content-Type': 'application/json'
        //     },
        //     body: JSON.stringify(formState.inputs)
        //   })
        //   .then(res => res.json())
        //   .then(data => {
        //     console.log(data);
        //   })
        //   .catch(error => {
        //     console.error(error);
        //   });
    }

    return ( 
        <>
        <span></span>
        <form onSubmit={authSubmitHandler}>
            {/* GLOBAL */}

            {!isLoginMode && (
            <>
            <Input element="input" id="firstName" name="firstName" type="text" label="First Name"
                    onInput={inputHandler} />
            <Input element="input" id="lastName" name="lastName" type="text" label="Last Name"
                    onInput={inputHandler} />
            <Select id="role" name="role" label="Select Role" arrayOfData={roles} onSelect={inputHandler} />
            </>
            )}

            {/* STUDENT */}

            {(!isLoginMode && formState.inputs.role.value === 'student') && (
            <>
            <Input element="input" id="lrn" name="lrn" type="number" label="LRN"
                    onInput={inputHandler} />
            <Select id="section" name="section" label="Select Section" arrayOfData={sections} onSelect={inputHandler} />
            </>
            )}

            {/* ADMIN */}

            {(!isLoginMode && formState.inputs.role.value === 'admin') && (
            <>
            <br/>
            <Select id="adviseeSection" name="adviseeSection" label="Select Advisee Section" arrayOfData={sections} onSelect={inputHandler} /><br/>
            {((formState.inputs.adviseeSection.value && formState.inputs.adviseeSection.value !== "Select Advisee Section")) && (
                <>
                <span>Advisee Section: {Object.fromEntries(sections)[formState.inputs.adviseeSection.value]}</span>
                <br/>
                </>
            )}<br/>

            <span>Add Subject Classes</span><br/>
            I teach
            <Select variant="secondary" size="small" id="subject" name="subject" label="what subject" arrayOfData={subjects} onSelect={midInputHandler} />
            at
            <Select id="section" name="section" label="what section" arrayOfData={sections} onSelect={midInputHandler} />
            <Button variant="secondary" size="small" type="button" onClick={addSubjectClassHandler} >
                Add
            </Button><br/>
            {(Object.keys(formState.inputs.subjectClasses.value).length !== 0) && (
            <>
            <span>Subject Classes:</span>
            <ul>
                {/* {(formState.inputs.subjectClasses.value.map((item, i) => (
                    <li key={i}>{Object.fromEntries(sections)[item]} <Button variant="secondary" size="small" onClick={() => { removeFromList(formState.inputs.subjectClasses.value, item); setRender(!render); }}>x</Button></li>
                ))
                )} */}
            </ul><br/><br/>
            </>
            )}
            </>
            )}

            {/* PARENT */}

            {/* TODO */}
            {/* {(!isLoginMode && formState.inputs.role.value === 'parent') && (
            <>
            <Input element="input" id="lrn" name="lrn" type="text" label="LRN"
                    onInput={inputHandler} required="required" />
            <Select id="section" name="section" label="Select Section" arrayOfData={sections} onSelect={inputHandler} />
            </>
            )} */}

            {/* GLOBAL */}

            <br/><Input id="email" name="email" element="input" type="email" label="E-mail" onInput=  {inputHandler} />
            <Input id="password" name="password" element="input" type="password" label="Password"
                onInput={inputHandler} />
            <Button type="submit" size="small">{isLoginMode ? 'LOGIN' : 'SIGNUP'}</Button>
            <Button type="button" variant="secondary" size="small" onClick={switchModeHandler} >
                SWITCH TO {isLoginMode ? 'SIGNUP' : 'LOGIN'}
            </Button>
            </form>
        </> 
    );
}

export default Auth;
