import { TbMathSymbols } from "react-icons/tb";
import { RiEnglishInput } from "react-icons/ri";
import { GiMaterialsScience, GiArchiveResearch } from "react-icons/gi";
import {
  MdNaturePeople,
  MdBiotech,
  MdMapsHomeWork,
  MdLibraryAdd,
  MdCenterFocusStrong,
} from "react-icons/md";
import { BsCpuFill } from "react-icons/bs";
import { TbDevices2 } from "react-icons/tb";
import { FaGlobeAsia } from "react-icons/fa";

import PhilippineFlag from "../components/svgs/PhilippineFlag";
import MAPEH from "../components/svgs/MAPEH";
import Diversity from "../components/svgs/Diversity";

export const subjectIcons = {
  mathematics: <TbMathSymbols />,
  english: <RiEnglishInput />,
  science: <GiMaterialsScience />,
  environmental_science: <MdNaturePeople />,
  research: <GiArchiveResearch />,
  ict: <TbDevices2 />,
  filipino: <PhilippineFlag className="w-4 h-4 fill-current" />,
  ap: <FaGlobeAsia />,
  mapeh: <MAPEH className="w-4 h-4 fill-current" />,
  esp: <Diversity className="w-4 h-4 fill-current" />,
  tle: <MdMapsHomeWork />,
  "add-on": <MdLibraryAdd />,
  major: <MdCenterFocusStrong />,
  biotechnology: <MdBiotech />,
  electronics: <BsCpuFill />,
};

const customIconContainerClassName =
  "flex items-center justify-center pl-[1.5px] pr-[2.5px]";
const customIconClassName = "w-9 h-9 fill-indigo-600 hover:fill-indigo-400";

export const subjectIconsForSidebar = {
  mathematics: <TbMathSymbols />,
  english: <RiEnglishInput />,
  science: <GiMaterialsScience />,
  environmental_science: <MdNaturePeople />,
  research: <GiArchiveResearch />,
  ict: <TbDevices2 />,
  filipino: (
    <span className={customIconContainerClassName}>
      <PhilippineFlag className={customIconClassName} />
    </span>
  ),
  ap: <FaGlobeAsia />,
  mapeh: (
    <span className={customIconContainerClassName}>
      <MAPEH className={customIconClassName} />
    </span>
  ),
  esp: (
    <span className={customIconContainerClassName}>
      <Diversity className={customIconClassName} />
    </span>
  ),
  tle: <MdMapsHomeWork />,
  "add-on": <MdLibraryAdd />,
  major: <MdCenterFocusStrong />,
  biotechnology: <MdBiotech />,
  electronics: <BsCpuFill />,
};
