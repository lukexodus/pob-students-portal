import React, { useEffect, useState } from 'react'
import axios from "axios";
import { sectionsFromEntries } from '../config/sections'; 
import { subjectsFromEntries } from '../config/subjects'; 
import Button from "./Button";

const Requests = () => {
    const [accountRequests, setAccountRequests] = useState([]);
    const [getRequestsMsg, setGetRequestsMsg] = useState('');
    const [loading, setLoading] = useState('loading...');

    useEffect(() => {
        axios.get('/api/v1/users/requests')
            .then(res => {
                if (res.data.success) {
                    setAccountRequests(res.data.accounts);
                } else {
                    setGetRequestsMsg(res.data.msg);
                }
                setLoading('');
            })
            .catch(error => {
                console.error(error);
            });
    }, [])

    const approveRequest = (_id, firstName) => {
        if (confirm(`Are you sure you want to approve ${firstName}'s request?`)) {
            axios.patch('/api/v1/users/requests', {
                _id: _id
            })
                .then(res => {
                    setGetRequestsMsg(res.data.msg);
                    setLoading('');
                })
                .catch(error => {
                    console.error(error);
                });
        }
    }

    const rejectRequest = (_id, firstName) => {
        console.log(_id, firstName);
        if (confirm(`Are you sure you want to delete ${firstName}'s request?`)) {
            axios.delete(`/api/v1/users/requests/${_id}`)
                .then(res => {
                    setGetRequestsMsg(res.data.msg);
                    setLoading('');
                })
                .catch(error => {
                    console.error(error);
                });
        }
    }

    return (
        <>
        <h2>Account Requests</h2>
        <span>{getRequestsMsg}</span>
        <br/>
        <span>{loading}</span>
        <ul>
            {accountRequests.sort((a, b) => a.role.localCompare(b.role)).map((account, i) => (
                <li key={i}>
                    <Button variant="primary" size="small" type="button" onClick={() => approveRequest(account._id, account.firstName)} >Approve</Button>
                    <Button variant="secondary" size="small" type="button" onClick={() => rejectRequest(account._id, account.firstName)} >Reject</Button><br/>
                    <span>{account.role}</span><br/>
                    <span>{account.lastName}, {account.firstName}</span><br/>
                    <span>E-mail: {account.email}</span><br/>
                    {account.adviseeSection ? (<span>{sectionsFromEntries[account.adviseeSection]}</span>) : (<span>No Advisee Section</span>) }<br/>
                    <span><ul>{Object.keys(account.subjectClasses).map((section, j) => (
                        <li key={j}>
                            {sectionsFromEntries[section]}
                            <ul>
                                {account.subjectClasses[section].map((subject, k) => (
                                    <li key={k}>{subjectsFromEntries[subject]}</li>
                                ))}
                            </ul>
                        </li>
                    ))}</ul></span>
                </li>
            ))}
        </ul>
        </>
    )
}

export default Requests
