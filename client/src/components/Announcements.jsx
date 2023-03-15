import React, {useState} from 'react'
import Announcement from './Announcement';
import AddAnnouncement from './AddAnnouncement';
import { MdOutlineAdd } from 'react-icons/md';
import { useCustomModal } from './contexts/CustomModalContext';

const Announcements = ({announcements, isAnnouncementsReady, user, mode, ...props}) => {
    const { setCustomModal } = useCustomModal();
    const [announcementsSeeAll, setAnnouncementsSeeAll] = useState(false);

  return (
    <div className={`flex flex-col space-y-2 ${props.className && props.className}`}>
            <div className="flex justify-between flex-wrap">
              <h2 className="pr-16">Announcements</h2>
              {user.role === "admin" || user.role === "superadmin" ? <span className="flex items-center hover:underline" onClick={() => {setCustomModal(<AddAnnouncement mode={mode} setRefetch={props.setRefetch}/>)}}>
                <MdOutlineAdd size={20} className="text-white"/>
                <h5>Add Announcement</h5></span> : <></>}
            </div>
            {isAnnouncementsReady ? announcements.length !== 0 ?
            <div className="flex flex-col space-y-3">
              <ul className={`flex flex-col space-y-2 overflow-auto ${announcementsSeeAll ? 'overflow-visible max-h-screen' : 'max-h-[21rem]'}`}>
              {announcements.map((announcement, i) => (
                <li key={i} className="w-full"><Announcement announcement={announcement} user={user} announcements={announcements} setAnnouncements={props.setAnnouncements} /></li>
              ))}
              </ul>
              <p className="text-center hover:underline" onClick={() => {setAnnouncementsSeeAll(!announcementsSeeAll)}}>{announcementsSeeAll ? 'See less' : 'See all'}</p>
            </div> : <>No Announcements</>
            : 'loading...'}
          </div>
  )
}

export default Announcements
