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

    <div className="w-max">
        <h3>Add Requirement</h3>
        <form onSubmit={submitHandler}>
            <p>{formMsg}</p>
            <Input id="requirement" name="requirement" onInput={inputHandler} element="input" label="Requirement:&nbsp;" type="text" width="space-x-12"/>
            <Input id="details" name="details" onInput={inputHandler} element="textarea" label="Details:&nbsp;" type="text" placeholder="Optional" />
            <span className="flex justify-between w-full"><Input id="deadlineDate" name="deadlineDate" onInput={inputHandler} element="input" label="Deadline:&nbsp;" type="date" display="inline-block" />&nbsp;<Input id="deadlineTime" name="deadlineTime" onInput={inputHandler} element="input" type="time" display="inline-block" width="w-min" /></span><br/>
            <Button type="submit" size="small">Add Requirement</Button>
        </form>
    </div>

    )
}

export default AddRequirement
