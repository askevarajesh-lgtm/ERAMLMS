import { Button } from '@chakra-ui/react';
import React from 'react';

const Pagination = ({ totalCount, handlePageChange, current_page }) => {
  return new Array(totalCount).fill(0).map((el, i) => {
    const isActive = current_page === i + 1;
    return (
      <Button
        key={i}
        onClick={() => handlePageChange(i + 1)}
        variant={isActive ? 'crmPrimary' : 'crmSecondary'}
        size="sm"
        minW="36px"
        px={2}
        mx={0.5}
      >
        {i + 1}
      </Button>
    );
  });
};

export default Pagination;
