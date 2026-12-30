import styled from 'styled-components';

export const Container = styled.div`
  padding: 14px 12px 16px;
  height: 100%;
  max-height: 100%;
  overflow-y: auto;
  flex: 0 0 300px;
  width: 300px;
  scroll-snap-align: start;
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid rgba(226, 232, 240, 0.9);
  border-radius: 18px;
  opacity: ${(props) => (props.done ? 0.6 : 1)};

  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: 42px;
    margin-bottom: 6px;

    h2 {
      font-weight: 600;
      font-size: 15px;
      letter-spacing: 0.02em;
      color: #1e293b;
      padding: 0 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    button {
      width: 38px;
      height: 38px;
      min-width: 38px;
      border-radius: 999px;
      background: #3b5bfd;
      color: #fff;
      border: 0;
      cursor: pointer;
      font-size: 20px;
      box-shadow: 0 8px 16px rgba(59, 91, 253, 0.3);
    }
  }

  .CamadaTime {
    display: flex;
    align-items: center;
    margin-left: 6px;
    color: #94a3b8;
    gap: 18px;
    margin-bottom: 12px;
    font-size: 13px;
  }

  .Camada,
  .Time {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  ul {
    margin-top: 15px;
    display: block;
  }

  @media (max-width: 640px) {
    flex-basis: 84vw;
    width: 84vw;
  }
`;
