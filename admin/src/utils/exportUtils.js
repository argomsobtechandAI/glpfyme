export const exportToCSV = (data, columns, filename = 'export') => {
  // Filter out columns without titles (like raw action buttons)
  const activeCols = columns.filter(c => c.title && c.title !== 'ACTION' && c.title !== 'ACTIONS' && c.key !== 'action' && c.key !== 'actions');
  const headers = activeCols.map(c => c.title || '');
  
  const rows = data.map(item => {
    return activeCols.map(c => {
      let val = '';
      if (c.dataIndex) {
        if (typeof c.dataIndex === 'string') {
          val = item[c.dataIndex];
        } else if (Array.isArray(c.dataIndex)) {
          val = c.dataIndex.reduce((obj, key) => obj?.[key], item);
        }
      }
      
      // Parse profile/user objects
      if (val && typeof val === 'object') {
        if (val.first_name) {
          val = `${val.first_name} ${val.last_name || ''}`;
        } else {
          val = JSON.stringify(val);
        }
      }
      
      const valStr = String(val === undefined || val === null ? '' : val);
      return `"${valStr.replace(/"/g, '""')}"`;
    }).join(',');
  });
  
  const csvContent = "\uFEFF" + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportToPDF = (title, columns, data) => {
  const activeCols = columns.filter(c => c.title && c.title !== 'ACTION' && c.title !== 'ACTIONS' && c.key !== 'action' && c.key !== 'actions');
  const headers = activeCols.map(c => c.title || '');
  
  const rows = data.map(item => {
    return activeCols.map(c => {
      let val = '';
      if (c.dataIndex) {
        if (typeof c.dataIndex === 'string') {
          val = item[c.dataIndex];
        } else if (Array.isArray(c.dataIndex)) {
          val = c.dataIndex.reduce((obj, key) => obj?.[key], item);
        }
      }
      
      if (val && typeof val === 'object') {
        if (val.first_name) {
          val = `${val.first_name} ${val.last_name || ''}`;
        } else {
          val = JSON.stringify(val);
        }
      }
      
      return String(val === undefined || val === null ? '' : val);
    });
  });

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const htmlContent = `
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; padding: 40px; color: #1e293b; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; }
          .logo { font-size: 16px; font-weight: 800; color: #1b8b3b; text-transform: uppercase; letter-spacing: 0.05em; }
          .title { font-size: 24px; font-weight: 800; margin: 0; color: #0f172a; }
          .date { font-size: 11px; color: #64748b; font-weight: 700; text-transform: uppercase; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background-color: #f8fafc; border-bottom: 2px solid #e2e8f0; padding: 12px 10px; font-size: 9px; font-weight: 800; text-transform: uppercase; color: #64748b; text-align: left; letter-spacing: 0.05em; }
          td { border-bottom: 1px solid #f1f5f9; padding: 12px 10px; font-size: 11px; color: #334155; }
          tr:nth-child(even) td { background-color: #f8fafc; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="title">${title}</h1>
            <div class="logo">GLPfyme Admin Platform</div>
          </div>
          <div class="date">Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
        </div>
        <table>
          <thead>
            <tr>
              ${headers.map(h => `<th>${h}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${rows.map(row => `
              <tr>
                ${row.map(val => `<td>${val}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
        <script>
          window.onload = function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          };
        </script>
      </body>
    </html>
  `;
  
  printWindow.document.write(htmlContent);
  printWindow.document.close();
};
