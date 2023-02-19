import React, { useEffect, useState } from 'react'

const Requests = () => {
    const [requests, setRequests] = useState([]);
    const [getRequestsMsg, setGetRequestsMsg] = useState('');
    const [loading, setLoading] = useState('loading...');

    useEffect(() => {
        axios.get('/api/v1/users/requests')
            .then(res => {
                if (res.data.success) {
                    setRequests(res.data.accounts);
                } else {
                    setGetRequestsMsg(res.data.msg);
                }
                setLoading('');
            })
            .catch(error => {
                console.error(error);
            });
      }, [])

    return (
        <>
        <h2>Account Requests</h2>
        <span>{getRequestsMsg}</span>
        <br/>
        <span>{loading}</span>
        <ul>
            
        </ul>
        </>
    )
}

export default Requests
