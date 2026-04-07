import React, { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import axios from "axios";
import FilterPopup from "./FilterPopup";
import { useNavigate, Link } from "react-router-dom";
import { API_BASE_URL } from "../utils/api";

function ManageEntry() {
    const [response, setResponse] = useState(null);
    const [openFilterpop, setopenFilterpopup] = useState(false);
    const [showPopup, setShowPopup] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [data, setData] = useState([]);
    const [warehousedata, setWarehouseData] = useState([]);
    const [warehouse, setwarehouse] = useState("");
  const [notification, setNotification] = useState(false);
    const [filteredData, setFilteredData] = useState([]);
    const storedUserData = localStorage.getItem("user_data");
    const userData = JSON.parse(storedUserData);
    const org_id = userData.org_id;
    const [selectedIds, setSelectedIds] = useState([]);
    const [editedData, setEditedData] = useState([]);
    const handleEdit = (index, field, value) => {  
      const updatedData = [...editedData];  
      updatedData[index][field] = value;  
      setEditedData(updatedData);  
    };
    
  
  
    const handleSelectAll = (e) => {
      const checkboxes = document.querySelectorAll('input[type="checkbox"]');
      checkboxes.forEach((checkbox) => {
        checkbox.checked = e.target.checked;
      });
      const isChecked = e.target.checked;
      if (isChecked) {
        const allIds = data.map((item) => item.id);
        setSelectedIds(allIds);
      } else {
        setSelectedIds([]);
      }
    };
  
    useEffect(() => {
      axios
        .get(`${API_BASE_URL}/users/warehouse`, {
          params: {
            org_id: org_id,
          },
        })
        .then((response) => {
          const uniqueWarehouses = response.data.filter(
            (item, index, self) =>
              index === self.findIndex((t) => t.warehouse === item.warehouse)
          );
          setWarehouseData(uniqueWarehouses);
        })
        .catch((error) => {
          console.error(error);
        });
  
      axios
        .get(`${API_BASE_URL}/staging`, {
          params: {
            org_id: org_id,
            warehouse: "a",
          },
        })
        .then((response) => {
          setData(response.data);
          setEditedData(response.data);
          setFilteredData(response.data); // Initialize filtered data with full data
        })
        .catch((error) => {
          console.error(error);
        });
    }, [org_id]);
  
    const handleCheckboxChange = (e, binId) => {
      const isChecked = e.target.checked;
      if (isChecked) {
        setSelectedIds([...selectedIds, binId]);
      } else {
        setSelectedIds(selectedIds.filter((id) => id !== binId));
      }
    };
  
    function handleDelete() {
      setShowPopup(true);
    }
  
    const handleCancel = () => {
      setShowPopup(false);
    };
  
    const handleConfirm = () => {
      axios
        .delete(`${API_BASE_URL}/staging`, {
          data: {
            ids: selectedIds,
          },
        })
        .then((response) => {
          // console.log(response);
          // setResponse(response);
        setNotification(true)
          // window.history.go(0);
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
  
    const handleSelectChange = (event) => {  
      setwarehouse(event.target.value);  
      const filtered = data.filter((item) => {  
       const searchTerm = event.target.value.toLowerCase();  
       return item.warehouse.toLowerCase().includes(searchTerm);  
      });  
      setFilteredData(filtered);  
    };
    
    const handleApprove = () => {
      axios
        .post(`${API_BASE_URL}/staging/approve`, {
          params: {
            ids: selectedIds,
          },
        })
        .then((response) => {
          console.log(response);
          setResponse(response);
          
        })
        .catch((error) => {
          console.error(error);
        });
    };

    const Refrish = () => {
      window.history.go(0);
    }
  
    const handleSubmit = () => {
      const updatedData = editedData.map((item) => ({
        id: item.id,
        org_id: org_id,
        warehouse: item.warehouse,
        user_id: item.user_id,
        bin: item.bin,
        hu: item.hu,
        product: item.product,
        batch: item.batch,
        uom: item.uom,
        quentity: item.quentity,
        rec_status: item.rec_status,
        hu_status: item.hu_status,
        owner: item.owner,
        party_entitled: item.party_entitled,
        packaging_material: item.packaging_material,
        hu_type: item.hu_type,
      }));
      axios
        .put(`${API_BASE_URL}/staging`, updatedData)
        .then((response) => {
          console.log(response.status);
          if(response.status == 200){
            setResponse("Your changes have been saved successfully");
          }
        })
        .catch((error) => {
          console.error(error);
        });
    };
  
    const [searchQuery, setSearchQuery] = useState("");
  
    useEffect(() => {  
      const filtered = editedData.filter((item) => {  
       const searchTerm = searchQuery.toLowerCase();  
       const warehouseFilter = warehouse.toLowerCase();  
       return (  
        item.warehouse.toLowerCase().includes(warehouseFilter) &&  
        (item.warehouse.toLowerCase().includes(searchTerm) ||  
          item.user_id.toLowerCase().includes(searchTerm) ||  
          item.bin.toLowerCase().includes(searchTerm) ||  
          item.hu.toLowerCase().includes(searchTerm) ||  
          item.createdAt.toLowerCase().includes(searchTerm) ||  
          item.product.toLowerCase().includes(searchTerm) ||  
          item.batch.toLowerCase().includes(searchTerm) ||  
          item.uom.toLowerCase().includes(searchTerm) ||  
          item.quentity.toString().includes(searchTerm))  
       );  
      });  
      
      setFilteredData(filtered);  
    }, [editedData, searchQuery, warehouse]);
  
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
    const clearFilters = () => {  
        setFilteredData(data);  
        setopenFilterpopup(false)
      };
      const fieldMapping = {  
        user_id: 'User Id',  
        bin: 'Bin Id',  
        hu: 'Handling Unit',  
        product: 'Product Id',  
        batch: 'Batch Number',  
        uom: 'Unit of Measure',  
        quentity: 'Quantity',  
        rec_status: 'Record Status',  
        owner: 'Owner',  
        party_entitled: 'Party Entitled',  
        packaging_material: 'Packaging Material',  
        hu_type: 'HU Type',  
        // storage_type: 'Storage Type',  
        // storage_sec: 'Storage Section',  
        // Add more mappings as needed  
      };  
      console.log(Object.keys(data[0] || {}))
      const calculateWidth = (text) => {
        // Calculate width based on character count (adjust as needed)
        return `${Math.min(130 + text.length * 1, 900)}px`; // Limit max width
      };
      const openFilterpopup = () => {
        setopenFilterpopup(true)
      };
      const handleClose = () => {
        setResponse(false);
      };
      const handleClosefilter = () => {
        setopenFilterpopup(false)
      };
      const refreshTableData = () => {  
        axios
         .get(`${API_BASE_URL}/staging`, {
          params: {  
            org_id: org_id,  
            warehouse: "a",  
          },  
         })  
         .then((response) => {  
          setData(response.data);  
          setEditedData(response.data);  
          setFilteredData(response.data);  
         })  
         .catch((error) => {  
          console.error(error);  
         });  
      };  
  return (
    <div className="flex h-screen" style={{ backgroundColor: "#ECDFCC" }}>
       <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />
       <div
        className={`flex-1 transition-all duration-300 ${
          isSidebarCollapsed ? "ml-20" : "ml-60"
        } p-4`}
      >
        {response && 
          (response === "Your changes have been saved successfully" ? (
            <div className="fixed top-4 right-4 flex justify-end">
            <div className="rounded-lg p-4">
              <div id="alert-1" className="flex items-center p-4 mb-4 text-green-800 rounded-lg bg-white dark:bg-white-800 dark:text-green-400" role="alert">
                <svg className="flex-shrink-0 w-4 h-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5ZM9.5 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM12 15H8a1 1 0 0 1 0-2h1v-3H8a1 1 0 0 1 0-2h2a1 1 0 0 1 1 1v4h1a1 1 0 0 1 0 2Z"/>
                </svg>
                <span className="sr-only">Info</span>
                <div className="ms-3 text-sm font-medium">
                  {response}
                </div>
                <button type="button" onClick={handleClose} className="ms-auto -mx-1.5 -my-1.5 bg-white text-green-500 rounded-lg focus:ring-2 focus:ring-green-400 p-1.5 hover:bg-green-100 inline-flex items-center justify-center h-8 w-8 dark:bg-white-800 dark:text-green-400 dark:hover:bg-white-700" data-dismiss-target="#alert-1" aria-label="Close">
                  <span className="sr-only">Close</span>
                  <svg className="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
                    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M1 1l6 6m0 0l6 6M7 7l6-6M7 7l-6 6"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
           
          ) : response.data[0] === "Already approved" ? (
            <div className="fixed top-4 right-4 flex justify-end">
              <div className="rounded-lg p-4">
                <div id="alert-1" className="flex items-center p-4 mb-4 text-red-800 rounded-lg bg-white dark:bg-white-800 dark:text-red-400" role="alert">
                  <svg className="flex-shrink-0 w-4 h-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5ZM9.5 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM12 15H8a1 1 0 0 1 0-2h1v-3H8a1 1 0 0 1 0-2h2a1 1 0 0 1 1 1v4h1a1 1 0 0 1 0 2Z"/>
                  </svg>
                  <span className="sr-only">Info</span>
                  <div className="ms-3 text-sm font-medium">
                  The entry is already approved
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
          ) : response.data[0] === "Approved successfully" ? (
            <div className="fixed top-4 right-4 flex justify-end">
            <div className="rounded-lg p-4">
              <div id="alert-1" className="flex items-center p-4 mb-4 text-green-800 rounded-lg bg-white dark:bg-white-800 dark:text-green-400" role="alert">
                <svg className="flex-shrink-0 w-4 h-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5ZM9.5 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM12 15H8a1 1 0 0 1 0-2h1v-3H8a1 1 0 0 1 0-2h2a1 1 0 0 1 1 1v4h1a1 1 0 0 1 0 2Z"/>
                </svg>
                <span className="sr-only">Info</span>
                <div className="ms-3 text-sm font-medium">
                  Approved successfully
                </div>
                <button type="button" onClick={handleClose} className="ms-auto -mx-1.5 -my-1.5 bg-white text-green-500 rounded-lg focus:ring-2 focus:ring-green-400 p-1.5 hover:bg-green-100 inline-flex items-center justify-center h-8 w-8 dark:bg-white-800 dark:text-green-400 dark:hover:bg-white-700" data-dismiss-target="#alert-1" aria-label="Close">
                  <span className="sr-only">Close</span>
                  <svg className="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
                    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M1 1l6 6m0 0l6 6M7 7l6-6M7 7l-6 6"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
          ) : (
            <div className="fixed top-4 right-4 flex justify-end">
            <div className="rounded-lg p-4">
              <div id="alert-1" className="flex items-center p-4 mb-4 text-red-800 rounded-lg bg-white dark:bg-white-800 dark:text-red-400" role="alert">
                <svg className="flex-shrink-0 w-4 h-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5ZM9.5 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM12 15H8a1 1 0 0 1 0-2h1v-3H8a1 1 0 0 1 0-2h2a1 1 0 0 1 1 1v4h1a1 1 0 0 1 0 2Z"/>
                </svg>
                <span className="sr-only">Info</span>
                <div style={{width: '300px'}} className="ms-3 text-sm font-medium max-h-20 overflow-y-auto">
                  {response.data}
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
          ))}
        <div className="row ml-6 mt-2 flex">
          <h1 style={{ fontSize: "20px" }}>
            <button onClick={Refrish}>Manage Entry</button>
            <hr
              className="border-2 border-black rounded-xl"
              style={{ width: "100%" }}
            />
          </h1>
          <sup><a target="_blank" href="https://toshif1234.github.io/I-ET/stocksnap/help/#approval-process"><img src="/info.svg" style={{width:'80%', marginTop: '5px'}} alt="" /></a></sup>
          <button className="ml-4 mt-2" onClick={Refrish}><img src="/refresh.svg" alt="" /></button>
        </div>
        <div className="mt-2 ml-4">
          <div class="grid grid-cols-3 gap-4">
            <div className="flex mt-6">
              {/* <label htmlFor="">Select Warehouse</label> <br /> */}
              <select
                name="warehouse"
                aria-placeholder="select Warehouse"
                className="block  p-2 mb-4 border text-white pr-3 border-white rounded-lg"
                value={warehouse}
                style={{ backgroundColor: "#697565" }}
                onChange={handleSelectChange}
              >
                <option value="a" selected>
                  Select Warehouse
                </option>
                {warehousedata.map((item, index) => (
                  <option value={item.warehouse} key={index}>
                    {item.warehouse}
                  </option>
                ))}
              </select>
            <button className="block flex ml-3  p-2 mb-4 border text-white pr-3  border-white rounded-lg" style={{ backgroundColor: "#697565" }} onClick={handleApprove}>Approve</button>
            <button
              className="block  p-2 mb-4 ml-3 border text-white pr-3 border-white rounded-lg"
                style={{ backgroundColor: "#697565" }}
                onClick={openFilterpopup}
              >Filter</button>
            </div>
            <div class="relative w-full mt-6">
              
            </div>
            <div className="mt-6 flex">
              <button className="block flex  p-2 mb-4 border text-white pr-3  border-white rounded-lg" style={{ backgroundColor: "#697565" }} onClick={handleSubmit}>Save Edits</button>
              <button
                className="block flex  p-2 mb-4 border text-white pr-3 border-white ml-4 rounded-lg"
                style={{ backgroundColor: "#697565" }}
                onClick={handleDelete}
              >
                Delete
                <img
                  src="/delete.svg"
                  style={{ width: "50%" }}
                  className="ml-3"
                  alt=""
                />
              </button>
            </div>
          </div>
        </div>
        <div className="ml-2 mt-5" style={{width: '90%'}}>
          <div className="container mx-auto p-4 overflow-x-auto max-h-[66vh] overflow-y-auto" style={{ display: 'flex', width: '100%' }}>
            <table className="table-auto" style={{ width: '100%' }} >
              <thead className="sticky top-0">
                <tr style={{ background: "#fff" }}>
                  <th className="px-4 py-2">
                    <input
                      type="checkbox"
                      onChange={(e) => handleSelectAll(e)}
                    />
                  </th>
                  <th className="border px-4 py-2 whitespace-nowrap">User id</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Record Status</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Bin id</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Handling Unit</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Product id</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Batch</th>
                  <th className="border px-4 py-2 whitespace-nowrap">UOM</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Quantity</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Date</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Time</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Owner</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Party Entitled</th>
                  <th className="border px-4 py-2 whitespace-nowrap">Packaging Material</th>
                  <th className="border px-4 py-2 whitespace-nowrap">HU Type</th>
                  {/* <th className="px-4 py-2 whitespace-nowrap">Storage Type</th>
                  <th className="px-4 py-2 whitespace-nowrap">Storage Section</th> */}
                  {/* <th className="px-4 py-2">Delete</th> */}
                </tr>
              </thead>
              <br />
              <tbody className="text-center">
                {filteredData.map((item, index) => (
                  <tr key={index} style={{ background: item.local_id == 1 ? "#BCD1A6" : "#fff"  }}>
                    <td className="border px-4 py-2">
                      <input
                        type="checkbox"
                        value={item.id}
                        checked={selectedIds.includes(item.id)}  
                        onChange={(e) => handleCheckboxChange(e, item.id)}
                      />
                    </td>     
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.user_id}
                        style={{ width: calculateWidth(item.bin), background: item.local_id == 1 ? "#BCD1A6" : "#fff"    }}
                        onChange={(e) =>
                          handleEdit(index, "user_id", e.target.value)
                        }
                        readOnly
                      />
                    </td>
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.rec_status}
                        style={{ width: "100%", background: item.local_id == 1 ? "#BCD1A6" : "#fff"    }}
                        onChange={(e) =>
                          handleEdit(index, "rec_status", e.target.value)
                        }
                      />
                    </td>   
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.bin}
                        style={{ width: calculateWidth(item.bin), background: item.local_id == 1 ? "#BCD1A6" : "#fff" }}
                        onChange={(e) =>
                          handleEdit(index, "bin", e.target.value)
                        }
                      />
                    </td>
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.hu}
                        style={{ width: calculateWidth(item.hu), background: item.local_id == 1 ? "#BCD1A6" : "#fff" }}
                        onChange={(e) =>
                          handleEdit(index, "hu", e.target.value)
                        }
                      />
                    </td>
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.product}
                        style={{ width: calculateWidth(item.product), background: item.local_id == 1 ? "#BCD1A6" : "#fff" }}
                        onChange={(e) =>
                          handleEdit(index, "product", e.target.value)
                        }
                      />
                    </td>
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.batch}
                        style={ {width: calculateWidth(item.batch), background: item.local_id == 1 ? "#BCD1A6" : "#fff"}}
                        onChange={(e) =>
                          handleEdit(index, "batch", e.target.value)
                        }
                      />
                    </td>
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.uom}
                        style={{ width: "100%", background: item.local_id == 1 ? "#BCD1A6" : "#fff" }}
                        onChange={(e) =>
                          handleEdit(index, "uom", e.target.value)
                        }
                      />
                    </td>
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.quentity}
                        style={{ width: "100%", background: item.local_id == 1 ? "#BCD1A6" : "#fff" }}
                        onChange={(e) =>
                          handleEdit(index, "quentity", e.target.value)
                        }
                      />
                    </td>
                    <td className="border px-4 py-2" style={{ width: "100%" }}>{new Date(item.createdAt).toLocaleDateString('en-GB')}</td>
                    <td
                        className="border px-4 py-2"
                        style={{
                            width: "100%",
                            whiteSpace: "nowrap" // Prevents line breaks
                        }}
                        >
                        {new Date(item.createdAt).toLocaleTimeString("en-US", { 
                            hour: "numeric", 
                            minute: "numeric", 
                            hour12: true 
                        })}
                    </td>

                 
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.owner}
                        style={{ width: "100%", background: item.local_id == 1 ? "#BCD1A6" : "#fff" }}
                        onChange={(e) =>
                          handleEdit(index, "owner", e.target.value)
                        }
                      />
                    </td>
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.party_entitled}
                        style={{ width: "100%", background: item.local_id == 1 ? "#BCD1A6" : "#fff" }}
                        onChange={(e) =>
                          handleEdit(index, "party_entitled", e.target.value)
                        }
                      />
                    </td>
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.packaging_material}
                        style={{ width: "100%", background: item.local_id == 1 ? "#BCD1A6" : "#fff" }}
                        onChange={(e) =>
                          handleEdit(
                            index,
                            "packaging_material",
                            e.target.value
                          )
                        }
                      />
                    </td>
                    <td className="border px-4 py-2">
                      <input
                        type="text"
                        value={item.hu_type}
                        style={{ width: "100%",background: item.local_id == 1 ? "#BCD1A6" : "#fff" }}
                        onChange={(e) =>
                          handleEdit(index, "hu_type", e.target.value)
                        }
                      />
                    </td>
                    {/* <td className="px-4 py-2">{item.storage_type}</td>
                    <td className="px-4 py-2">{item.storage_sec}</td> */}
                  </tr>
                ))}
                {showPopup && (
                  <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex justify-center items-center">
                    <div className="bg-white rounded-lg shadow-md p-4 w-1/3">
                      <h2 className="text-lg font-bold mb-2">Confirm Delete</h2>
                      <p className="text-gray-600 mb-4">
                        Are you sure you want to delete this item?
                      </p>
                      <button
                        className="bg-green-500 hover:bg-green-700 text-white m-3 font-bold py-2 px-4 rounded"
                        onClick={handleConfirm}
                      >
                        Yes
                      </button>
                      <button
                        className="bg-red-500 hover:bg-red-700 text-white m-3 font-bold py-2 px-4 rounded"
                        onClick={handleCancel}
                      >
                        No
                      </button>
                    </div>
                  </div>
                )}
                {openFilterpop && (
                  <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex justify-center items-center">
                    <div className="bg-white rounded-lg shadow-md p-4 ">
                    <div className="flex justify-between">  
                      <div></div>  
                      <button className="" onClick={handleClosefilter}>close</button>  
                    </div>  
                    <FilterPopup  
                        fields={Object.keys(data[0] || {}).filter(field => !['id','org_id','warehouse','hu_status','local_id', 'createdAt', 'updatedAt', 'version'].includes(field)).map(field => ({ value: field, label: fieldMapping[field] || field }))}  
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
                       The Entry has been deleted successfully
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
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManageEntry;
