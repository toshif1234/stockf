import React, { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import axios from "axios";
import FilterPopup from "./FilterPopup";
import { API_BASE_URL } from "../utils/api";


function UserView() {
  const [openFilterpop, setopenFilterpopup] = useState(false);
  const [data, setData] = useState([]);
  const storedUserData = localStorage.getItem("user_data");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const userData = JSON.parse(storedUserData);
  const [filteredData, setFilteredData] = useState([]);
  const org_id = userData.org_id;
  const [showPopup, setShowPopup] = useState(false);
  const [showaddUser, setShowaddUser] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [notification, setNotification] = useState(false);
  const [warehouse, setwarehouse] = useState('');  
  const [user_id, setUsername] = useState('');  
  const [email, setEmail] = useState('');  
  const [password, setPassword] = useState('');  
  const [role, setrole] = useState('');  
  const [error, setError] = useState(null);
  var c=0;
  const handleClosefilter = () => {
    setopenFilterpopup(false)
  };
  const handleCloseAdduser = () => {
    setShowaddUser(false)
  };
  const clearFilters = () => {  
    setopenFilterpopup(false)
    setFilteredData(data);  
  };  
  const fieldMapping = {  
    user_id: 'User Id',  
    bin: 'Bin Id',  
    warehouse: 'Warehouse Id',  
    email: 'Email Id',  
    password: 'Password',  
    role: 'Role',  
    status: 'Status',  
    rec_status: 'Record Status',  
    owner: 'Owner',  
    party_entitled: 'Party Entitled',  
    packaging_material: 'Packaging Material',  
    hu_type: 'HU Type',  
    // Add more mappings as needed  
  };  

  const openFilterpopup = () => {
    setopenFilterpopup(true)
  };

  const applyFilters = (filters) => {  
    setopenFilterpopup(false)
    const filtered = data.filter((item) => {  
     return filters.every((filter) => {  
      if (filter.to === null) {  
        return item[filter.field].toString().includes(filter.from);  
      }  
      return item[filter.field] >= filter.from && item[filter.field] <= filter.to;  
     });  
    });  
    setFilteredData(filtered);  
  };

  useEffect(() => {

    axios
      .get(`${API_BASE_URL}/users`, {
        params: { org_id },
      })
      .then((response) => {
        console.log(response.data)
        setFilteredData(response.data)
        setData(response.data);
      })
      .catch((error) => {
        console.error(error);
      });
  }, [org_id]);
  const handleClick = (id) => {
    setSelectedId(id);
    setShowPopup(true);
  };

  const handleConfirm = () => {
    // Call API or perform some action to delete the item
    console.log(`Deleting item with id ${selectedId}`);
    axios
      .delete(`${API_BASE_URL}/users/${selectedId}`)
      .then((response) => {
        console.log(response);
        // window.history.go(0);
        setNotification(true)
      })
      .catch((error) => {
        console.error(error);
      });
    setShowPopup(false);
  };

  if(notification){
    setTimeout(() => {
    window.history.go(0);
      setNotification(false);
    }, 2000); // 15 seconds
  }


  const handleCancel = () => {
    setShowPopup(false);
    setShowaddUser(false);
  };
  const handleClose = () => {
    setNotification(false);
  };
  const handleStatusChange = (id, statuss) => {
    axios
      .put(`${API_BASE_URL}/users/${id}`, {
        status: statuss === 1 ? "0" : "1",
      })
      .then((response) => {
        console.log(response);
        window.history.go(0);
      })
      .catch((error) => {
        console.error(error);
      });
  };
  function addUser() {
    setShowaddUser(true);
  }
  const handleSubmit = async (event) => {  
    event.preventDefault();  
   try {  
    axios.post(`${API_BASE_URL}/users/`, {   
      org_id: userData.org_id,  
      warehouse,
      user_id,   
      password,
      role,  
      email,
      status: '1', 
    }) 
    .then((response) => {  
      if (response.data.success) {   
        window.history.go(0);
       // Redirect to protected route   
      } else {   
       setError(response.data.message);   
      }  
    })  
    .catch((error) => {  
      setError(error.message);  
    }); 
     
   } catch (error) {  
    setError(error.message);  
   }  
   window.history.go(0);
   setShowaddUser(false);

  };  
  const handleRefresh = () => {
    window.history.go(0);
  }
  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-100 via-slate-200/70 to-slate-100">
       <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />
       <div
        className={`flex-1 transition-all duration-300 ${
          isSidebarCollapsed ? "ml-20" : "ml-60"
        } p-4`}
      >
        <div className="row ml-6 mt-5 flex">
          <h1 style={{ fontSize: "30px" }}>User Maintenance <hr className="border-2 border-black rounded-xl" style={{width:'100%'}} /></h1><button className="ml-4 mt-2" onClick={handleRefresh}><img src="/refresh.svg" alt="" /></button>
        </div>
        <div className="px-4 mt-6">
          <div className="table-shell">
            <div className="table-shell__toolbar">
              <div>
                <h2>User Directory</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Manage access for {filteredData.length} {filteredData.length === 1 ? "user" : "users"} across the organisation.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={openFilterpopup}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-emerald-400 hover:text-emerald-500"
                >
                  Filter
                </button>
                <button
                  onClick={() => addUser()}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-600 hover:to-emerald-500"
                >
                  <img src="/adduser.svg" className="h-4 w-4" alt="Add user" />
                  Add User
                </button>
              </div>
            </div>
            <div className="table-scroll" style={{ maxHeight: "65vh" }}>
              <table className="min-w-full">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Warehouse</th>
                    <th scope="col">User Id</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredData.map((item, index) => (
                    <tr key={index}>
                      <td className="whitespace-nowrap">{index + 1}</td>
                      <td className="whitespace-nowrap">{item.warehouse ? item.warehouse : "-"}</td>
                      <td className="whitespace-nowrap font-semibold text-slate-900">{item.user_id}</td>
                      <td className="whitespace-nowrap text-slate-600">{item.email}</td>
                      <td className="whitespace-nowrap">{item.role}</td>
                      <td className="whitespace-nowrap">
                        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-600">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-slate-300 text-emerald-500 focus:ring-emerald-400"
                            checked={Number(item.status) === 1}
                            onChange={() => handleStatusChange(item.user_id, item.status)}
                          />
                          <span className={`table-badge ${Number(item.status) === 1 ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                            {Number(item.status) === 1 ? "Active" : "Disabled"}
                          </span>
                        </label>
                      </td>
                      <td className="whitespace-nowrap text-right">
                        <button
                          className="inline-flex items-center gap-2 rounded-full border border-red-200 px-3 py-2 text-sm font-semibold text-red-500 transition hover:border-red-400 hover:bg-red-50"
                          onClick={() => handleClick(item.user_id)}
                        >
                          <img src="/delete.svg" className="h-4 w-4" alt="Delete" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        {showaddUser && (
              <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex justify-center items-center">
                <div className="bg-white rounded-lg shadow-md p-4 w-1/2">
                <div className="flex justify-between">  
                      <div></div>  
                      <button className="" onClick={handleCloseAdduser}><b>X</b></button>  
                    </div>
                  <form
                    className="w-full justify-center mt-9 "
                    onSubmit={handleSubmit}
                  >
                    
                    <label htmlFor="warehouse" style={{ color: "#3C3D37" }}>
                      warehouse Id
                    </label>
                    <input
                      type="text"
                      className="block w-full p-2 mb-4 border text-white bg-dark border-white rounded-lg"
                      style={{ backgroundColor: "#3C3D37" }}
                      value={warehouse}
                      required
                      onChange={(event) => setwarehouse(event.target.value)}
                    />
                    <label htmlFor="email" style={{ color: "#3C3D37" }}>
                      Email
                    </label>
                    <input
                      type="email"
                      className="block w-full p-2 mb-4 border text-white border-gray-400 rounded-lg"
                      style={{ backgroundColor: "#3C3D37" }}
                      value={email}
                      required
                      onChange={(event) => setEmail(event.target.value)}
                    />
                     <label htmlFor="user_id" style={{ color: "#3C3D37" }}>
                      User Id
                    </label>
                    <input
                      type="text"
                      className="block w-full p-2 mb-4 border text-white border-gray-400 rounded-lg"
                      style={{ backgroundColor: "#3C3D37" }}
                      value={user_id}
                      required
                      onChange={(event) => setUsername(event.target.value)}
                    />
                    <label htmlFor="password" style={{ color: "#3C3D37" }}>
                      Password
                    </label>
                    <input
                      type="password"
                      className="block w-full p-2 mb-4 text-white border border-light-400 rounded-lg"
                      style={{ backgroundColor: "#3C3D37" }}
                      value={password}
                      required
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <label htmlFor="">Select Role</label>
                   <div className="flex ml-4">
                   <label htmlFor="role" style={{ color: "#3C3D37" }}>
                      Manager
                    </label>
                    <input
                      type="radio"
                      name="role"
                      className="block ml-3 mt-1  border text-white border-gray-400"
                      style={{ backgroundColor: "#3C3D37" }}
                      value='Manager'
                      required
                      onChange={(event) => setrole(event.target.value)}
                    />
                   </div>
                    <div className="flex ml-4">
                    <label htmlFor="role" style={{ color: "#3C3D37" }}>
                      Operator
                    </label>
                    <input
                      type="radio"
                      name="role"
                      required
                      className="block mt-1 ml-3 border text-white border-gray-400 rounded-lg"
                      style={{ backgroundColor: "#3C3D37" }}
                      value='Operator'
                      onChange={(event) => setrole(event.target.value)}
                    />
                    </div>
                    <button
                      type="submit"
                      className="text-white font-bold w-full py-2 mt-4 px-4 rounded-lg"
                      style={{ backgroundColor: "#697565" }}
                    >
                      Create
                    </button>
                  </form>
                </div>
              </div>
            )}
             {openFilterpop && (
                  <div className="fixed inset-0 bg-gray-600 bg-opacity-90 flex justify-center items-center">
                    <div className="rounded-lg pr-4 pl-4 pb-4 ">
                    <div className="flex justify-between">  
                      <div></div>  
                      <button style={{color: 'black'}} className="mr-2 rounded-lg" onClick={handleClosefilter}><b>X</b></button>  
                    </div>  
                    <FilterPopup  
                          fields={Object.keys(data[0] || {}).filter(field => !['id','org_id', 'createdAt', 'updatedAt', 'version'].includes(field)).map(field => ({ value: field, label: fieldMapping[field] || field }))}  
                          onApplyFilters={applyFilters}  
                          onClearFilters={() => clearFilters()}  
                        />
                    
                    </div>
                  </div>
                )}
                {notification && (
                 <div className="fixed top-4 right-4 flex justify-end">
                 <div className="rounded-lg p-4">
                   <div id="alert-1" className="flex items-center p-4 mb-4 text-red-800 rounded-lg bg-white dark:bg-white-800 dark:text-red-400" role="alert">
                     <svg className="flex-shrink-0 w-4 h-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
                       <path d="M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5ZM9.5 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM12 15H8a1 1 0 0 1 0-2h1v-3H8a1 1 0 0 1 0-2h2a1 1 0 0 1 1 1v4h1a1 1 0 0 1 0 2Z"/>
                     </svg>
                     <span className="sr-only">Info</span>
                     <div className="ms-3 text-sm font-medium">
                       The User has been deleted successfully
                     </div>
                     <button type="button" onClick={handleClose} className="ms-auto -mx-1.5 -my-1.5 bg-white text-red-500 rounded-lg focus:ring-2 focus:ring-red-400 p-1.5 hover:bg-red-100 inline-flex items-center justify-center h-8 w-8 dark:bg-white-800 dark:text-red-400 dark:hover:bg-white-700" data-dismiss-target="#alert-1" aria-label="Close">
                       <span className="sr-only">Close</span>
                       <svg className="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
                         <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M1 1l6 6m0 0l6 6M7 7l6-6M7 7l-6 6"/>
                       </svg>
                     </button>
                   </div>
                 </div>
               </div>
               
                )}
      </div>
    </div>
  );
}

export default UserView;
