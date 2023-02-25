import React, { useState, useEffect } from 'react'
import { useForm, processFormState } from './hooks/form-hook'
import Input from './Input'
import Button from './Button'
import axios from "axios";

const fieldEmptyMsg = 'Some of the required fields are empty.';

const AddRequirement = () => {
    const [formState, inputHandler] = useForm({
        requirement: { value: '' },
        details: { value: '' },
        deadlineDate: { value: '' },
        deadlineTime: { value: '' }
    })

    const [formMsg, setFormMsg] = useState('');

    const submitHandler = (event) => {
        event.preventDefault();
        const processedFormState = processFormState(formState);
        console.log(processedFormState);

        if (
            !processFormState.requirement ||
            !processFormState.deadlineDate ||
            !processFormState.deadlineTime
        ) {
            setFormMsg(fieldEmptyMsg);
            return;
        }
        axios.post("/api/v1/requirements", JSON.stringify(processedFormState), {
            headers: {
                'Content-Type': 'application/json'
            }
        })
            .then(res => {
                setFormMsg(res.data.msg);
            })
            .catch(err => {
                console.error(err);
            })

    }

    return (

    <div>
        <h3>Add Requirement</h3>
        <form onSubmit={submitHandler}>
            <span>{formMsg}</span><br/>
            <Input id="requirement" name="requirement" onInput={inputHandler} element="input" label="Requirement:&nbsp;" type="text" /><br/>
            <Input id="details" name="details" onInput={inputHandler} element="input" label="Details:&nbsp;" type="text" placeholder="Optional" /><br/>
            <Input id="deadlineDate" name="deadlineDate" onInput={inputHandler} element="input" label="Deadline:&nbsp;" type="date" />&nbsp;<Input id="deadlineTime" name="deadlineTime" onInput={inputHandler} element="input" type="time" /><br/>
            <Button type="submit" size="small">Add</Button>
        </form>
    </div>

    )
}

export default AddRequirement
