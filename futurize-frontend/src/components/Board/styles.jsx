import styled from 'styled-components';

export const ContainerBoard = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 18px 14px 22px;
  height: calc(100dvh - 113px);
  min-height: 380px;
  width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x proximity;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar {
    height: 10px;
  }
  &::-webkit-scrollbar-thumb {
    background: #a5b4fc;
    border-radius: 999px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }

  @media (max-width: 640px) {
    padding: 12px 10px 16px;
    height: calc(100dvh - 113px);
  }
`;
