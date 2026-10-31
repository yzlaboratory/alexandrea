import { type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { CircularProgress, Stack } from '@mui/material';
import { useSession } from './SessionContext';

function RequireAuth(): ReactNode {
  const { status } = useSession();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <Stack sx={{ alignItems: 'center', py: 10 }}>
        <CircularProgress />
      </Stack>
    );
  }

  if (status === 'anonymous') {
    const from = location.pathname + location.search;
    return <Navigate to="/login" state={{ from }} replace />;
  }

  return <Outlet />;
}

export default RequireAuth;
