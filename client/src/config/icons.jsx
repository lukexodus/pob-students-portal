import { TbMathSymbols } from 'react-icons/tb'
import { RiEnglishInput } from 'react-icons/ri';
import { GiMaterialsScience, GiArchiveResearch } from 'react-icons/gi';
import { MdNaturePeople, MdBiotech, MdMapsHomeWork, MdLibraryAdd, MdCenterFocusStrong } from 'react-icons/md';
import { BsCpuFill } from 'react-icons/bs';
import { TbDevices2 } from 'react-icons/tb';
import { FaGlobeAsia } from 'react-icons/fa';

import PhilippineFlag from '../components/icons/PhilippineFlag';
import MAPEH from '../components/icons/MAPEH';
import Diversity from '../components/icons/Diversity';

export const subjectIcons = {
  'mathematics': <TbMathSymbols/>,
  'english': <RiEnglishInput/>,
  'science': <GiMaterialsScience/>,
  'environmental_science': <MdNaturePeople/>,
  'research': <GiArchiveResearch/>,
  'ict': <TbDevices2 />,

  'filipino': <PhilippineFlag className="w-4 h-4 fill-white"/>,

  'ap': <FaGlobeAsia/>,

  'mapeh': 
  <MAPEH className="w-4 h-4 fill-white" />,

  'esp': <Diversity className="w-4 h-4 fill-white"/>,

  'tle': <MdMapsHomeWork/>,
  'add-on': <MdLibraryAdd/>,
  'major': <MdCenterFocusStrong/>,
  'biotechnology': <MdBiotech/>,
  'electronics': <BsCpuFill/>,
}
