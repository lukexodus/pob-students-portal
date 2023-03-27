import React, { useEffect, useState } from "react";
import { useData } from "./contexts/DataContext";
import Events from "./Events";

const Main = () => {
  const [dataStringified, setDataStringified] = useState("");

  const { data } = useData();
  useEffect(() => {
    if (data) {
      setDataStringified(JSON.stringify(data, null, 2));
    }
  }, [data]);

  return (
    <div>
      <h1>Home</h1>
      <Events />
      <p>{dataStringified ? dataStringified : ""}</p>
      {/* <ScheduleInput/> */}
      <div>
        <p>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
          eiusmod tempor incididunt ut labore et dolore magna aliqua. Enim nunc
          faucibus a pellentesque sit amet porttitor eget. Et egestas quis ipsum
          suspendisse ultrices gravida dictum fusce. Ullamcorper morbi tincidunt
          ornare massa eget egestas. Duis convallis convallis tellus id. Est
          ultricies integer quis auctor elit sed vulputate. Morbi leo urna
          molestie at elementum. Nunc id cursus metus aliquam. Adipiscing
          tristique risus nec feugiat in. Sed faucibus turpis in eu. Erat
          imperdiet sed euismod nisi..
        </p>
        <br />
        <p>
          Egestas dui id ornare arcu. Feugiat scelerisque varius morbi enim.
          Semper eget duis at tellus at urna. Sed egestas egestas fringilla
          phasellus faucibus scelerisque eleifend donec. Ac tortor vitae purus
          faucibus ornare suspendisse sed nisi. Ut sem viverra aliquet eget sit
          amet tellus cras adipiscing. Ac tortor dignissim convallis aenean et
          tortor at risus. Fermentum et sollicitudin ac orci phasellus egestas
          tellus rutrum. Tristique senectus et netus et. Tortor condimentum
          lacinia quis vel eros donec ac odio tempor. Vestibulum lectus mauris
          ultrices eros in cursus turpis massa tincidunt. Nulla facilisi nullam
          vehicula ipsum a arcu cursus vitae. Arcu dictum varius duis at
          consectetur lorem donec massa..
        </p>
        <br />
        <p>
          Eu scelerisque felis imperdiet proin fermentum leo. Erat imperdiet sed
          euismod nisi porta lorem mollis aliquam. In hac habitasse platea
          dictumst vestibulum rhoncus. Tempus quam pellentesque nec nam. Lectus
          nulla at volutpat diam ut venenatis tellus. Vestibulum lorem sed risus
          ultricies tristique nulla aliquet enim tortor. Enim ut tellus
          elementum sagittis vitae et leo duis ut. Augue interdum velit euismod
          in pellentesque massa placerat duis ultricies. Amet consectetur
          adipiscing elit duis tristique sollicitudin nibh sit amet. Mauris in
          aliquam sem fringilla. Urna et pharetra pharetra massa massa ultricies
          mi quis. Donec ultrices tincidunt arcu non sodales neque sodales..
        </p>
        <br />
        <p>
          Turpis massa tincidunt dui ut ornare lectus sit amet. Arcu bibendum at
          varius vel pharetra vel turpis nunc. Urna porttitor rhoncus dolor
          purus non enim praesent elementum. Neque laoreet suspendisse interdum
          consectetur. Nisl nisi scelerisque eu ultrices vitae auctor. Tellus at
          urna condimentum mattis pellentesque id. Massa sed elementum tempus
          egestas. Pharetra pharetra massa massa ultricies. Quis ipsum
          suspendisse ultrices gravida. Hendrerit gravida rutrum quisque non
          tellus orci ac auctor augue. Nibh cras pulvinar mattis nunc sed. In
          nulla posuere sollicitudin aliquam ultrices sagittis orci a
          scelerisque. Ac turpis egestas sed tempus urna et pharetra pharetra
          massa. Mauris vitae ultricies leo integer malesuada nunc. Rhoncus est
          pellentesque elit ullamcorper dignissim cras tincidunt lobortis
          feugiat..
        </p>
        <br />
        <p>
          Vulputate eu scelerisque felis imperdiet proin fermentum leo vel orci.
          Pharetra pharetra massa massa ultricies mi quis hendrerit. Nisi quis
          eleifend quam adipiscing vitae proin sagittis. Eu lobortis elementum
          nibh tellus. Ornare lectus sit amet est placerat in egestas erat.
          Interdum consectetur libero id faucibus nisl tincidunt eget nullam
          non. Donec pretium vulputate sapien nec sagittis aliquam malesuada
          bibendum arcu. Lacus suspendisse faucibus interdum posuere lorem. Eget
          mauris pharetra et ultrices neque ornare aenean euismod. Euismod
          elementum nisi quis eleifend quam adipiscing vitae proin. Amet mauris
          commodo quis imperdiet massa tincidunt nunc. Blandit cursus risus at
          ultrices. Elit sed vulputate mi sit amet. Orci dapibus ultrices in
          iaculis nunc. Nisl purus in mollis nunc sed. Vestibulum morbi blandit
          cursus risus.
        </p>
        <br />
        <p>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
          eiusmod tempor incididunt ut labore et dolore magna aliqua. Enim nunc
          faucibus a pellentesque sit amet porttitor eget. Et egestas quis ipsum
          suspendisse ultrices gravida dictum fusce. Ullamcorper morbi tincidunt
          ornare massa eget egestas. Duis convallis convallis tellus id. Est
          ultricies integer quis auctor elit sed vulputate. Morbi leo urna
          molestie at elementum. Nunc id cursus metus aliquam. Adipiscing
          tristique risus nec feugiat in. Sed faucibus turpis in eu. Erat
          imperdiet sed euismod nisi..
        </p>
        <br />
        <p>
          Egestas dui id ornare arcu. Feugiat scelerisque varius morbi enim.
          Semper eget duis at tellus at urna. Sed egestas egestas fringilla
          phasellus faucibus scelerisque eleifend donec. Ac tortor vitae purus
          faucibus ornare suspendisse sed nisi. Ut sem viverra aliquet eget sit
          amet tellus cras adipiscing. Ac tortor dignissim convallis aenean et
          tortor at risus. Fermentum et sollicitudin ac orci phasellus egestas
          tellus rutrum. Tristique senectus et netus et. Tortor condimentum
          lacinia quis vel eros donec ac odio tempor. Vestibulum lectus mauris
          ultrices eros in cursus turpis massa tincidunt. Nulla facilisi nullam
          vehicula ipsum a arcu cursus vitae. Arcu dictum varius duis at
          consectetur lorem donec massa..
        </p>
        <br />
        <p>
          Eu scelerisque felis imperdiet proin fermentum leo. Erat imperdiet sed
          euismod nisi porta lorem mollis aliquam. In hac habitasse platea
          dictumst vestibulum rhoncus. Tempus quam pellentesque nec nam. Lectus
          nulla at volutpat diam ut venenatis tellus. Vestibulum lorem sed risus
          ultricies tristique nulla aliquet enim tortor. Enim ut tellus
          elementum sagittis vitae et leo duis ut. Augue interdum velit euismod
          in pellentesque massa placerat duis ultricies. Amet consectetur
          adipiscing elit duis tristique sollicitudin nibh sit amet. Mauris in
          aliquam sem fringilla. Urna et pharetra pharetra massa massa ultricies
          mi quis. Donec ultrices tincidunt arcu non sodales neque sodales..
        </p>
        <br />
        <p>
          Turpis massa tincidunt dui ut ornare lectus sit amet. Arcu bibendum at
          varius vel pharetra vel turpis nunc. Urna porttitor rhoncus dolor
          purus non enim praesent elementum. Neque laoreet suspendisse interdum
          consectetur. Nisl nisi scelerisque eu ultrices vitae auctor. Tellus at
          urna condimentum mattis pellentesque id. Massa sed elementum tempus
          egestas. Pharetra pharetra massa massa ultricies. Quis ipsum
          suspendisse ultrices gravida. Hendrerit gravida rutrum quisque non
          tellus orci ac auctor augue. Nibh cras pulvinar mattis nunc sed. In
          nulla posuere sollicitudin aliquam ultrices sagittis orci a
          scelerisque. Ac turpis egestas sed tempus urna et pharetra pharetra
          massa. Mauris vitae ultricies leo integer malesuada nunc. Rhoncus est
          pellentesque elit ullamcorper dignissim cras tincidunt lobortis
          feugiat..
        </p>
        <br />
        <p>
          Vulputate eu scelerisque felis imperdiet proin fermentum leo vel orci.
          Pharetra pharetra massa massa ultricies mi quis hendrerit. Nisi quis
          eleifend quam adipiscing vitae proin sagittis. Eu lobortis elementum
          nibh tellus. Ornare lectus sit amet est placerat in egestas erat.
          Interdum consectetur libero id faucibus nisl tincidunt eget nullam
          non. Donec pretium vulputate sapien nec sagittis aliquam malesuada
          bibendum arcu. Lacus suspendisse faucibus interdum posuere lorem. Eget
          mauris pharetra et ultrices neque ornare aenean euismod. Euismod
          elementum nisi quis eleifend quam adipiscing vitae proin. Amet mauris
          commodo quis imperdiet massa tincidunt nunc. Blandit cursus risus at
          ultrices. Elit sed vulputate mi sit amet. Orci dapibus ultrices in
          iaculis nunc. Nisl purus in mollis nunc sed. Vestibulum morbi blandit
          cursus risus.
        </p>
        <br />
      </div>
    </div>
  );
};

export default Main;
