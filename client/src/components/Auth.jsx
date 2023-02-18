import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import { useForm, processFormState } from './hooks/form-hook';
import axios from "axios";
import Input from "./Input";
import Select from "./Select";
import Button from "./Button";
import roles from "../config/roles";
import sections from "../config/sections";
import subjects from "../config/subjects";
import { API_URL } from "../config/config";
import { setLocalStorage } from "../services/auth"
import { validateLRN } from "../utils/utils";

const whatSubject = "what subject";
const whatSection = "what section";
const selectRole = "Select Role";
const selectSection = "Select Section";

const validateForm = (formState, isLoginMode) => {
    const fieldEmptyMsg = 'Some of the required fields are empty.';
    let LRNInvalidMsg = '';
    if (!isLoginMode) {
        if (!formState.role || formState.role === selectRole) {return false;}
        if (
            !formState.firstName ||
            !formState.lastName ||
            !formState.email ||
            !formState.password
        ) {return fieldEmptyMsg;}
        else if (
            formState.role === "student" 
        ) {
            if (
                (!formState.lrn ||
                    !formState.section || formState.section === selectSection)
            ) { return fieldEmptyMsg; } else {
                LRNInvalidMsg = validateLRN(String(formState.lrn))
                if (LRNInvalidMsg) { return LRNInvalidMsg; }
            }
        }
        else if (
            formState.role === "admin" &&
            (!formState.subjectClasses)
        ) {return fieldEmptyMsg;}
    } else {
        if (
            !formState.email ||
            !formState.password
        ) {return fieldEmptyMsg;}
    }
    return '';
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
        subject: { value: whatSubject },
        section: { value: whatSection }
    })

    const navigate = useNavigate();

    const [LRNValidationMsg, setLRNValidationMsg] = useState('');
    const [subjectClassValidationMsg, setSubjectClassValidationMsg] = useState('');
    const [formValidationMsg, setFormValidationMsg] = useState('');
    const [render, setRender] = useState(false);
    const [isLoginMode, setIsLoginMode] = useState(true);
    const [authRoute, setAuthRoute] = useState(`${API_URL}/api/v1/users/register`);

    const gradeLevelHandler = useCallback(inputHandler, [formState.section])

    useEffect(() => {
        gradeLevelHandler("gradeLevel", formState.inputs.section.value.match(/^\d*/)[0])
    }, [formState.inputs.section.value])

    useEffect(() => {
        const role = formState.inputs.role.value;
        if (role === "student") {
            setFormData({
                ...formState.inputs,
                adviseeSection: { value: '' },
                subjectClasses: { value: {} }
            })
        } else if (role === "admin") {
            setFormData({
                ...formState.inputs,
                lrn: { value: 0 },
                section: { value: '' }
            })
        } else if (role === "parent") {
            setFormData({
                ...formState.inputs,
                lrn: { value: 0 },
                adviseeSection: { value: '' },
                subjectClasses: { value: {} }
            })
        }
    }, [formState.inputs.role.value])

    const switchModeHandler = () => {
        setIsLoginMode(!isLoginMode);
        if(isLoginMode) {
            setAuthRoute(`${API_URL}/api/v1/users/register`);
        } else {
            setAuthRoute(`${API_URL}/api/v1/users/login`);
            setFormData({
                ...formState.inputs,
                firstName: {value: ''},
                lastName: {value: ''},
                role: {value: ''},
                LRN: {value: 0},
                section: { value: '' },
                adviseeSection: { value: '' },
                subjectClasses: { value: {} },
                gradeLevel: { value: '' }
            })
        }
    };  

    const addSubjectClassHandler = () => {
        const section = midDataState.inputs.section.value;
        const subject = midDataState.inputs.subject.value;
        if ((section === whatSection || !section) || (subject === whatSubject  || !subject)) {
            setSubjectClassValidationMsg('Please enter both subject and section.');
            return
        } else {
            setSubjectClassValidationMsg('');
        }

        if (!formState.inputs.subjectClasses.value[section]) {
            formState.inputs.subjectClasses.value[section] = [subject];
            setRender(!render);
        } else if (formState.inputs.subjectClasses.value[section].includes(subject)) {
            return
        } else {
            formState.inputs.subjectClasses.value[section].push(subject)
            setRender(!render);
        }
    }; 

    const authSubmitHandler = (event) => {
        event.preventDefault();
        console.log("Form State: ", formState.inputs);
        const processedFormState = processFormState(formState.inputs);
        console.log("processed Form State: ", processedFormState);

        const validationStr = validateForm(processedFormState, isLoginMode);
        if (validationStr) {
            setFormValidationMsg(validationStr);
            return
        } else {
            setFormValidationMsg('');
        }

        console.log("authRoute ", authRoute);
        
        // axios.get(`${API_URL}/api/v1/users/protected`)
        //     .then(res => {
        //         console.log("res.data ", res.data);
        //         setLocalStorage(res.data)
        //     })
        //     .catch(error => {
        //         console.log("An error occured.")
        //         console.error(error);
        //     })
        // }

        // axios.post(authRoute, JSON.stringify(processedFormState), {
        //     headers: {
        //         'Content-Type': 'application/json'
        //     }
        // })
        //     .then(res => {
        //         console.log("res.data ", res.data);
        //         setLocalStorage(res.data);
        //         navigate('/');
        //     })
        //     .catch(error => {
        //         console.log("An error occured.")
        //         console.error(error);
        //     })
    }

    return ( 
        <>
        <span>{formValidationMsg}</span>
        <form onSubmit={authSubmitHandler}>
            {/* GLOBAL */}

            {!isLoginMode && (
            <>
            <Input element="input" id="firstName" name="firstName" type="text" label="First Name"
                    onInput={inputHandler} />
            <Input element="input" id="lastName" name="lastName" type="text" label="Last Name"
                    onInput={inputHandler} />
            <Select id="role" name="role" label={selectRole} arrayOfData={roles} onSelect={inputHandler} />
            </>
            )}

            {/* STUDENT */}

            {(!isLoginMode && formState.inputs.role.value === 'student') && (
            <>
            <Input element="input" id="lrn" name="lrn" type="number" label="LRN"
                    onInput={inputHandler} />
            <Select id="section" name="section" label={selectSection} arrayOfData={sections} onSelect={inputHandler} />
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
            <Select variant="secondary" size="small" id="subject" name="subject" label={whatSubject} arrayOfData={subjects} onSelect={midInputHandler} />
            at
            <Select id="section" name="section" label={whatSection} arrayOfData={sections} onSelect={midInputHandler} />
            <Button variant="secondary" size="small" type="button" onClick={addSubjectClassHandler} >
                Add
            </Button>
            <span>{subjectClassValidationMsg}</span><br/>
            {(Object.keys(formState.inputs.subjectClasses.value).length !== 0) && (
            <>
            <span>Subject Classes:</span>
            <ul>
                {(Object.keys(formState.inputs.subjectClasses.value).map((section, i) => (
                    <li key={i}>{Object.fromEntries(sections)[section]} <Button variant="secondary" size="small" onClick={() => { delete formState.inputs.subjectClasses.value[section]; setRender(!render); }}>x</Button>
                    <ul>
                        {(formState.inputs.subjectClasses.value[section].map((subject, j) => (
                            <li key={j}>{Object.fromEntries(subjects)[subject]}</li>
                        )))}
                    </ul>
                    </li>
                ))
                )}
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
