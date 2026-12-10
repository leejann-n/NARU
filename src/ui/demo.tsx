import { createContext, useContext } from 'react';

/** 둘러보기(데모) 세션인가. Screen이 "데모" 배지를 모든 화면 위에 붙이는 데 쓴다 (A-09). */
export const DemoContext = createContext(false);
export const useIsDemo = () => useContext(DemoContext);

/** 제한(restricted) 계정인가. Screen이 상단 배너를 붙이는 데 쓴다 (S-07). */
export const RestrictedContext = createContext(false);
export const useIsRestricted = () => useContext(RestrictedContext);
