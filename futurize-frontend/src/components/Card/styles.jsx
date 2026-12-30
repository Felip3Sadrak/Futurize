import styled, { css } from 'styled-components';

export const Container = styled.div`
  position: relative;
  background: var(--fz-surface);
  border-radius: 14px;
  margin-bottom: 12px;
  padding: 14px 15px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.07);
  border: 1px solid var(--fz-border);
  border-top: 5px solid #c7d7fe;
  cursor: grab;
  transition: transform 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 22px rgba(15, 23, 42, 0.1);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
  }

  h4 {
    font-size: 15px;
    font-weight: 600;
    color: var(--fz-ink);
    margin-bottom: 4px;
    overflow-wrap: anywhere;
  }

  p {
    display: flex;
    align-items: center;
    font-size: 13.5px;
    color: var(--fz-muted);
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  .Data {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
    color: #94a3b8;
    font-size: 12.5px;
  }

  .Checkdata {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .Prioridade {
    background: #eef2ff;
    color: #3730a3;
    border-radius: 999px;
    padding: 3px 10px;
    font-weight: 600;
    font-size: 12px;
  }

  .Prioridade p {
    display: flex;
  }

  .TempoPerfil {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px dashed #e2e8f0;
  }

  .Pessoa {
    display: flex;
    align-items: center;
    gap: 5px;
    color: #64748b;
    font-size: 12.5px;
    cursor: pointer;
  }

  .Perfil img {
    width: 32px;
    height: 32px;
    border-radius: 100%;
  }

  .acoes-card {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .edit-card {
    color: #407bff;
    cursor: pointer;
    font-size: 20px;
  }

  .delete-card {
    color: #94a3b8;
    cursor: pointer;
    font-size: 20px;
  }

  .delete-card:hover {
    color: #dc2626;
  }

  ${(props) =>
    props.isDragging &&
    css`
      border: 2px dashed rgba(0, 0, 0, 0.2);
      background: transparent;
      box-shadow: none;
      cursor: grabbing;

      p,
      img,
      header {
        opacity: 0;
      }
    `}
`;

export const Label = styled.span`
  width: 11px;
  height: 11px;
  border-radius: 100%;
  display: inline-block;
  flex: 0 0 auto;
  background: ${(props) => props.color || '#94a3b8'};
`;
