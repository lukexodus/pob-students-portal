import React, {useState, useEffect} from 'react'
import { useToast } from './contexts/ToastContext';
import { usePopupModal } from './contexts/PopupModalContext';
import ButtonGroup from './ButtonGroup';
import ContentFallbackCards1 from './ContentFallbackCards1'
import { useData } from './contexts/DataContext';
import axios from 'axios';
import UserCard from './UserCard';
import e from 'cors';

const ManageUsers = () => {
    const { setToast } = useToast();
    const { setPopupModal } = usePopupModal();
    const { data } = useData();
    const [isLocalDataReady, setIsLocalDataReady] = useState(false);
    const [isAdminUsersReady, setIsAdminUsersReady] = useState(false);
    const [isParentUsersReady, setIsParentUsersReady] = useState(false);
    const [isStudentUsersReady, setIsStudentUsersReady] = useState(false);

    const [category, setCategory] = useState('admin');
    const [adminUsers, setAdminUsers] = useState([]);
    const [parentUsers, setParentUsers] = useState([]);
    const [studentUsers, setStudentUsers] = useState([]);

    const categories = [
        {
            name: "Admins",
            value: "admin",
        },
        {
            name: "Parents",
            value: "parent",
        },
        {
            name: "Students",
            value: "student",
        }
    ]

    useEffect(() => {
        if (data) {
            setIsLocalDataReady(true);
        }
    }, [data])

    useEffect(() => {
        setToast(null);
        axios.get('/api/v1/users/users' , {
            params: {
                category
            }
        })
            .then(res => {
                if (res.data.success) {
                    if (category === 'admin') {
                        setAdminUsers(res.data.users)
                        setIsAdminUsersReady(true);
                    } else if (category === 'parent') {
                        setParentUsers(res.data.users)
                        setIsParentUsersReady(true);
                    } else if (category === 'student') {
                        setStudentUsers(res.data.users)
                        setIsStudentUsersReady(true);
                    }
                } else {
                    setToast({message: res.data.msg, icon: 'cross'})
                }
            })
            .catch(err => {
                console.error(err);
            })
    }, [category])

    const deleteUserHandler = (ids) => {
        let users = [];
        if (category === 'admin') {
            users = adminUsers;
        } else if (category === 'parent') {
            users = parentUsers;
        } else if (category === 'student') {
            users = studentUsers;
        }
        console.log("users", users);
        console.log("ids", ids);
        const usersToBeDeleted = users.filter(user => ids.includes(user._id));
        const usersToBeDeletedStrings = usersToBeDeleted.map(user => `${user.firstName} ${user.lastName}`)
        console.log("users to be deleted", usersToBeDeleted);
        setPopupModal({message: `Are you sure you want to delete these users: ${usersToBeDeletedStrings.join(', ')}?`, variant: 'danger', handler: () => {
            axios.delete('/api/v1/users/users' , {
                params: {
                    ids
                }
            })
                .then(res => {
                    if (res.data.success) {
                        setToast({message: res.data.msg, icon: 'check'})
                        let setUsers;
                        if (category === 'admin') {
                            setUsers = setAdminUsers;
                        } else if (category === 'parent') {
                            setUsers = setParentUsers;
                        } else if (category === 'student') {
                            setUsers = setStudentUsers;
                        }
                        setUsers(prevState => {
                            const updatedUsersList = prevState.filter(user => ids.find(id=>id!==user._id));
                            return updatedUsersList;
                        });
                    } else {
                        setToast({message: res.data.msg, icon: 'cross'})
                    }
                })
                .catch(err => {
                    console.error(err);
                })
        }})

    }

  return (
    <>
    {isLocalDataReady ? 
    <div>
        <h1 className="mb-9">Manage Users</h1>
        <ButtonGroup options={categories} stateHandler={setCategory} state={category} />
        <div className="py-3"></div>
        { category === 'admin' ? isAdminUsersReady ?
        <>
        <ul className="flex flex-row flex-wrap max-w-full">
        {adminUsers.map((user, i) => (
            <li key={i} className="w-[21rem] mr-5 mb-5"><UserCard account={user} map={data.map} action='remove' primaryHandler={() => {deleteUserHandler([user._id])}} /></li>
        ))}
        </ul>
        </>
        :
        <ContentFallbackCards1/>
        : ''
        }
        { category === 'parent' ? isParentUsersReady ?
        <>
        <p>parent</p>
        </>
        :
        <ContentFallbackCards1/>
        : ''
        }
        { category === 'student' ? isStudentUsersReady ?
        <>
        <p>student</p>
        </>
        :
        <ContentFallbackCards1/>
        : ''
        }
    </div> :
    <>
    <div className="animate-pulse">
        <div className="ml-5 w-56 h-12 bg-indigo-500 rounded-xl"></div>
        <div className="py-4"></div>
        <div className="ml-5 w-60 h-11 bg-indigo-500 rounded-xl"></div>
        <div className="py-3"></div>
    </div> 
    <ContentFallbackCards1/>
    </>
    }
    </>
  )
}

export default ManageUsers
