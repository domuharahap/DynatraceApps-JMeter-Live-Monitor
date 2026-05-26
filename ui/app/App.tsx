import { Page } from "@dynatrace/strato-components-preview/layouts";
import React from "react";
import { Route, Routes } from "react-router-dom";
import { Data } from "./pages/Data";
import { DynatraceView } from "./pages/DynatraceView";
import { Header } from "./components/Header";
import { JmeterView } from "./pages/JmeterView";
import { Monitor } from "./pages/Monitor";
import { TimeframeProvider } from "./monitor/TimeframeContext";

export const App = () => {
  return (
    <TimeframeProvider>
      <Page>
        <Page.Header>
          <Header />
        </Page.Header>
        <Page.Main>
          <Routes>
            <Route path="/" element={<Monitor />} />
            <Route path="/monitor" element={<Monitor />} />
            <Route path="/dynatrace" element={<DynatraceView />} />
            <Route path="/jmeter" element={<JmeterView />} />
            <Route path="/data" element={<Data />} />
          </Routes>
        </Page.Main>
      </Page>
    </TimeframeProvider>
  );
};
