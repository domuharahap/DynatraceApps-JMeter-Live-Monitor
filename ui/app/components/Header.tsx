import React from "react";
import { Link, useLocation } from "react-router-dom";
import { AppHeader } from "@dynatrace/strato-components-preview/layouts";

export const Header = () => {
  const { pathname } = useLocation();
  const isMonitor = pathname === "/" || pathname.startsWith("/monitor");
  const isDt = pathname.startsWith("/dynatrace");
  const isJmeter = pathname.startsWith("/jmeter");
  const isData = pathname.startsWith("/data");
  return (
    <AppHeader>
      <AppHeader.Logo as={Link} to="/" appName="JMeter Live Monitor" />
      <AppHeader.Navigation>
        <AppHeader.NavigationItem as={Link} to="/monitor" isSelected={isMonitor}>
          Live Monitor
        </AppHeader.NavigationItem>
        <AppHeader.NavigationItem as={Link} to="/dynatrace" isSelected={isDt}>
          Dynatrace View
        </AppHeader.NavigationItem>
        <AppHeader.NavigationItem as={Link} to="/jmeter" isSelected={isJmeter}>
          JMeter View
        </AppHeader.NavigationItem>
        <AppHeader.NavigationItem as={Link} to="/data" isSelected={isData}>
          DQL Explorer
        </AppHeader.NavigationItem>
      </AppHeader.Navigation>
    </AppHeader>
  );
};
