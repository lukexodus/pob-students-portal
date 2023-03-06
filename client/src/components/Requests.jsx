import React, { useEffect, useState } from 'react'
import axios from "axios";
import Button from "./Button";
import { useToast } from './contexts/ToastContext';
import PageFallback1 from './PageFallback1';

import { usePopupModal } from './contexts/PopupModalContext';

const Requests = () => {
    const [accountRequests, setAccountRequests] = useState([]);
    const [sections, setSections] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [isDataReady, setIsDataReady] = useState(false);

    const { setToast } = useToast();
    const { setPopupModal } = usePopupModal();

    useEffect(() => {
        axios.get('/api/v1/users/requests')
            .then(res => {
                if (res.data.success) {
                    console.log(res.data);
                    setAccountRequests(res.data.accounts);
                    setSections(res.data.sections);
                    setSubjects(res.data.subjects);
                    setIsDataReady(true);
                } else {
                    setToast({message: res.data.msg, icon: 'cross'});
                }
            })
            .catch(error => {
                console.error(error);
            });
    }, [])

    const approveRequest = (_id, firstName, role, nonTeaching) => {
        setPopupModal({message: `Are you sure you want to approve ${firstName}'s request? Upon approval, the user will have access to some school records and the ability to change them.`, handler: () => {
            axios.patch('/api/v1/users/requests', {
                _id: _id, role: role, nonTeaching: nonTeaching
            })
                .then(res => {
                    if (res.data.success) {
                        setToast({message: res.data.msg, icon: "check", lifetime: 10000})
                        setAccountRequests(prevState => {
                            const updatedRequests = prevState.filter(request => request._id !== _id);
                            return updatedRequests;
                        });
                    } else {
                        setToast({message: res.data.msg, icon: "cross"})
                    }
                })
                .catch(error => {
                    console.error(error);
                });
        }})
    }

    const rejectRequest = (_id, firstName) => {
        setPopupModal({message: `Are you sure you want to delete ${firstName}'s request?`, handler: () => {
            axios.delete(`/api/v1/users/requests/${_id}`)
                .then(res => {
                    if (res.data.success) {
                        setToast({message: res.data.msg, icon: "check", lifetime: 10000})
                        setAccountRequests(prevState => {
                            const updatedRequests = prevState.filter(request => request._id !== _id);
                            return updatedRequests;
                        });
                    } else {
                        setToast({message: res.data.msg, icon: "cross"})
                    }
                })
                .catch(error => {
                    console.error(error);
                });
        }})
    }

    return (
    <>
    {isDataReady ? 
        <>
        <h2 className="mb-5">Account Requests</h2>
        <ul className="flex flex-row flex-wrap max-w-full">
            {accountRequests.sort((a, b) => a.role.localeCompare(b.role)).map((account, i) => (
                <li key={i} className="bg-indigo-500 rounded-xl p-5 flex flex-col w-[21rem] justify-between mr-5 mb-5 shadow-md">

                    <div className="flex flex-col space-y-1">
                    <span className="flex flex-row items-center justify-between space-x-10 mb-2"><span className="uppercase bg-indigo-400 px-2 py-1 rounded-md text-xs">{account.role}</span>
                    {!account.role === 'admin' ? ('') : account.nonTeaching ? (<small>Non-teaching staff</small>) : (<small>Teaching staff</small>) }</span>

                    <span><b>Name</b>: {account.firstName} {account.lastName}</span><br/>

                    <span><b>E-mail</b>: {account.email}</span><br/>


                    {!account.role === 'admin' ? ('') : account.nonTeaching ? ('') : account.adviseeSection ? (<span><b>Advisee Section</b>: {sections.find(doc => doc.value === account.adviseeSection).name}</span>) : (<span className="font-semibold">No Advisee Section</span>) }<br/>

                    {!account.nonTeaching ? (<><b>Subject Classes:</b><span>
                    <ul>{Object.keys(account.subjectClasses).map((section, j) => (
                        <li key={j} className="p-1">
                            {sections.find(doc => doc.value === section).name}
                            <ul>
                                {account.subjectClasses[section].map((subject, k) => (
                                    <li key={k} className="text-sm mr-4 inline-block">{subjects.find(doc => doc.value === subject).name}</li>
                                ))}
                            </ul>
                        </li>
                    ))}</ul>
                    </span></>) : '' }
                    </div>

                    <span className="mt-5">
                    <Button variant="primary" size="small" type="button" onClick={() => approveRequest(account._id, account.firstName, account.role, account.nonTeaching)} >Approve</Button>
                    <Button variant="secondary" size="small" type="button" onClick={() => rejectRequest(account._id, account.firstName)} >Reject</Button></span>

                </li>
            ))}
        </ul>
        </> :
        <PageFallback1/> 
    }
    </>
    )
}

export default Requests
