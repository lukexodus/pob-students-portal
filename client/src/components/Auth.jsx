import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import roles from "../config/roles";
import { storeToken } from "../services/auth"
import { validateLRN, scrollToTop } from "../utils/utils";
import { useForm, processFormState } from './hooks/form-hook';
import Input from "./Input";
import Select from "./Select";
import Button from "./Button";
import { useUser } from './contexts/UserContext'; 
import { useMap } from './contexts/MapContext';

const whatSubject = "what subject";
const whatSection = "what section";
const selectRole = "Select Role";
const selectSection = "Select Section";
const selectAdviseeSection = "Select Advisee Section";

const validateForm = (formState, isLoginMode) => {
    const fieldEmptyMsg = 'Some of the required fields are empty.';
    let LRNInvalidMsg = '';
    if (!isLoginMode) {
        if (!formState.role || formState.role === selectRole) {return fieldEmptyMsg;}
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
            formState.role === "admin" && !formState.nonTeaching &&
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
        gradeLevel: { value: '' },
        nonTeaching: { value: '' }
    })

    const [midDataState, midInputHandler] = useForm({
        subject: { value: whatSubject },
        section: { value: whatSection }
    })

    const formRef = useRef(null);

    const navigate = useNavigate();

    const { setUser } = useUser();
    const { setMap } = useMap();

    const [serverMsg, setServerMsg] = useState('');
    const [subjectClassValidationMsg, setSubjectClassValidationMsg] = useState('');
    const [formValidationMsg, setFormValidationMsg] = useState('');
    const [render, setRender] = useState(false);
    const [isLoginMode, setIsLoginMode] = useState(true);
    const [authRoute, setAuthRoute] = useState(`/api/v1/users/login`);
    const [sections, setSections] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [isNonTeaching, setIsNonTeaching] = useState(false);

    const location = useLocation();
    let stateDataMsg;
    const stateData = location.state;
    if (stateData) {
        stateDataMsg = stateData.msg
    }

    const gradeLevelHandler = useCallback(inputHandler, [formState.section])

    useEffect(() => {
        axios.get('/api/v1/data', {
            params: {dataToFetch: JSON.stringify(['sections', 'subjects'])}
        })
        .then(res => {
            if (res.data.success) {
                setSections(res.data.sections);
                setSubjects(res.data.subjects);
                setMap({subjects: res.data.subjects, sections: res.data.sections})
            } else {
                setServerMsg(res.data.msg);
            }
            console.log(res.data);
        })
        .catch(err => {
            console.error(err);
        })
    }, [])

    useEffect(() => {
        gradeLevelHandler("gradeLevel", formState.inputs.section.value.match(/^\d*/)[0])
    }, [formState.inputs.section.value])

    useEffect(() => {
        const role = formState.inputs.role.value;
        if (role === "student") {
            setFormData({
                ...formState.inputs,
                adviseeSection: { value: '' },
                subjectClasses: { value: {} },
                nonTeaching: { value: '' }
            })
        } else if (role === "admin") {
            setFormData({
                ...formState.inputs,
                lrn: { value: 0 },
                section: { value: '' },
                nonTeaching: { value: isNonTeaching }
            })
        } else if (role === "parent") {
            setFormData({
                ...formState.inputs,
                lrn: { value: 0 },
                adviseeSection: { value: '' },
                subjectClasses: { value: {} },
                nonTeaching: { value: '' }
            })
        }
    }, [formState.inputs.role.value])

    const switchModeHandler = () => {
        setIsLoginMode((prev) => !prev);
        setServerMsg(''); 
        setFormValidationMsg('');
        setIsNonTeaching(false);
        setSubjectClassValidationMsg('');
        if(isLoginMode) {
            setAuthRoute(`/api/v1/users/register`);
        } else {
            setAuthRoute(`/api/v1/users/login`);
            setFormData({
                ...formState.inputs,
                firstName: {value: ''},
                lastName: {value: ''},
                role: {value: ''},
                lrn: {value: 0},
                section: { value: '' },
                adviseeSection: { value: '' },
                subjectClasses: { value: {} },
                gradeLevel: { value: '' },
                nonTeaching: { value: '' }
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
            setRender((prev) => !prev);
        } else if (formState.inputs.subjectClasses.value[section].includes(subject)) {
            return
        } else {
            formState.inputs.subjectClasses.value[section].push(subject)
            setRender((prev) => !prev);
        }
    }; 

    const authSubmitHandler = (event) => {
        event.preventDefault();

        setServerMsg('');
        if (formState.inputs.adviseeSection.value === selectAdviseeSection) {
            formState.inputs.adviseeSection.value = '';
        } else if (formState.inputs.nonTeaching.value) {
            formState.inputs.subjectClasses.value = {};
        }
        const processedFormState = processFormState(formState.inputs);

        console.log("processedFormState ", processedFormState);

        const validationStr = validateForm(processedFormState, isLoginMode);
        if (validationStr) {
            setFormValidationMsg(validationStr);
            scrollToTop()
            return
        } else {
            setFormValidationMsg('');
        }

        axios.post(authRoute, JSON.stringify(processedFormState), {
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(res => {
            console.log("res.data ", res.data);
            if (res.data.success) {
                if (res.data.role === 'student') {
                    storeToken(res.data);
                    setUser(res.data.user);
                    navigate('/');
                } else {
                    if (res.data.mode === 'login') {
                        storeToken(res.data);
                        setUser(res.data.user);
                        navigate('/dashboard');
                    } else {
                        setServerMsg('Account requested. Please ask for the approval of your account from the school admins.');
                        scrollToTop();
                        formRef.current.reset();
                        setFormData({
                            email: { value: ''},
                            password: {value: ''},
                            firstName: {value: ''},
                            lastName: {value: ''},
                            role: {value: ''},
                            LRN: {value: 0},
                            section: { value: '' },
                            adviseeSection: { value: '' },
                            subjectClasses: { value: {} },
                            gradeLevel: { value: '' },
                            nonTeaching: { value: '' }
                        })
                    }
                }
            } else {
                setServerMsg(res.data.msg);
                scrollToTop();
            }
    })      
        .catch(error => {
            console.log("(Auth) An error occured.")
            console.error(error);
        })
    }

    return ( 
        <div className="max-w-lg">
        <h3 className="text-center py-1">{isLoginMode ? 'LOGIN' : 'SIGN UP'}</h3>
        <div className="text-center">{stateDataMsg}</div>
        <div className="text-center">{serverMsg}</div>
        <div className="text-red-300 text-center">{formValidationMsg}</div>
        <div className="pb-1"></div>
        <form onSubmit={authSubmitHandler} ref={formRef}>
            {/* GLOBAL */}

            {!isLoginMode && (
            <>
            <Input element="input" id="firstName" name="firstName" type="text" label="First Name:&nbsp;"
                    onInput={inputHandler} />
            <Input element="input" id="lastName" name="lastName" type="text" label="Last Name:&nbsp;"
                    onInput={inputHandler} />
            <span className="flex items-center justify-between"><span>{selectRole}:&nbsp;</span><Select id="role" name="role" label={selectRole} arrayOfData={roles} onSelect={inputHandler} /></span>
            </>
            )}

            {/* STUDENT */}

            {(!isLoginMode && formState.inputs.role.value === 'student') && (
            <>
            <span className="flex items-center justify-between"><span>{selectSection}:&nbsp;</span><Select id="section" name="section" label={selectSection} arrayOfData={sections} onSelect={inputHandler} /></span>
            <Input element="input" id="lrn" name="lrn" type="number" label="LRN:&nbsp;" onInput={inputHandler} />
            </>
            )}

            {/* ADMIN */}

            {(!isLoginMode && formState.inputs.role.value === 'admin') && (
            <>
            <br/><hr/>
            <br/>
            <span className="flex items-center justify-between"><span>{selectAdviseeSection}:&nbsp;</span><Select id="adviseeSection" name="adviseeSection" label={selectAdviseeSection} arrayOfData={sections} onSelect={inputHandler} disabled={isNonTeaching} /></span>
            {((formState.inputs.adviseeSection.value && formState.inputs.adviseeSection.value !== selectAdviseeSection)) && (
                <>
                <span className={`${isNonTeaching ? "opacity-50" : "" } ml-5 px-4 max-w-md duration-300 py-2 my-3 bg-indigo-500 rounded-lg flex flex-col shadow-sm`}><span className="text-lg border-b border-indigo-300 mb-2 py-1">{sections.find(doc => doc.value === formState.inputs.adviseeSection.value).name}</span><span>Advisee Section</span></span>
                </>
            )}<br/>

            <span>Add Subject Classes</span><br/>
            <span className="text-center w-full">
            I teach&nbsp;
            <Select variant="secondary" size="small" id="subject" name="subject" label={whatSubject} arrayOfData={subjects} onSelect={midInputHandler} display="inline-block" disabled={isNonTeaching} />&nbsp;
            at&nbsp;
            <Select id="section" name="section" label={whatSection} arrayOfData={sections} onSelect={midInputHandler} display="inline-block" disabled={isNonTeaching} />&nbsp;
            <Button variant="secondary" size="small" type="button" onClick={addSubjectClassHandler} disabled={isNonTeaching} >
                Add
            </Button>
            </span><br/>
            <div className="text-center w-full text-red-300 pb-2 pt-1 inline-block">{subjectClassValidationMsg}</div><br/>
            {(Object.keys(formState.inputs.subjectClasses.value).length !== 0) && (
            <>
            <span className="mt-2 inline-block">Subject Classes:</span>
            <ul className={`${isNonTeaching ? "opacity-50" : "" } pl-5 max-w-md duration-300`}>
                {(Object.keys(formState.inputs.subjectClasses.value).map((section, i) => (
                    <li key={i} className="px-4 py-2 my-3 bg-indigo-500 rounded-lg shadow-sm"><span className="flex items-center justify-between mb-2 py-1 border-b border-indigo-300"><span className="text-lg">{sections.find(doc => doc.value === section).name}</span> <Button disabled={isNonTeaching} pill={true} className="hover:hover:bg-red-500" variant="secondary" size="small" onClick={() => { delete formState.inputs.subjectClasses.value[section]; setRender((prev) => !prev); }}>X</Button></span>
                    <ul>
                        {(formState.inputs.subjectClasses.value[section].map((subject, j) => (
                            <li key={j} className="inline-block mr-6">{subjects.find(doc => doc.value === subject).name}</li>
                        )))}
                    </ul>
                    </li>
                ))
                )}
            </ul><br/>
            </>
            )}<Input id="nonTeaching" name="nonTeaching" element="input" type="checkbox" label="&nbsp;Non-teaching staff" labelPosition="right" onInput={inputHandler} width="w-max" checked ={isNonTeaching} onClick={() => { setIsNonTeaching(prev => !prev) } } /><br/><hr/><br/>
            </>
            )}

            {/* PARENT (TODO) */}

            {/* {(!isLoginMode && formState.inputs.role.value === 'parent') && (
            <>
            <Input element="input" id="lrn" name="lrn" type="text" label="LRN"
                    onInput={inputHandler} required="required" />
            <Select id="section" name="section" label="Select Section" arrayOfData={sections} onSelect={inputHandler} />
            </>
            )} */}

            {/* GLOBAL */}

            <Input id="email" name="email" element="input" type="email" label="E-mail:&nbsp;" onInput={inputHandler} />
            <Input id="password" name="password" element="input" type="password" label="Password:&nbsp;"
                onInput={inputHandler} />
            <Button type="submit" size="small" className="mt-3">{isLoginMode ? 'LOGIN' : 'SIGN UP'}</Button>
            <Button type="button" variant="secondary" size="small" onClick={switchModeHandler} >
                SWITCH TO {isLoginMode ? 'SIGN UP' : 'LOGIN'}
            </Button>
            </form>
        </div> 
    );
}

export default Auth;
